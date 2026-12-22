import { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { FileText, ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react';

// ─── Helpers ────────────────────────────────────────────────────────────────

const trunc = (s = '', n = 80) =>
  s.length > n ? s.slice(0, n) + '…' : s;

const truncId = (s = '', n = 16) =>
  String(s).length > n ? String(s).slice(0, n) + '…' : String(s);

/** Average calculated_similarity_score from nested patent infringement rows */
const avgPatentScore = (infRows = []) => {
  const scores = infRows
    .map(r => r.calculated_similarity_score ?? r.similarity_score ?? null)
    .filter(v => v !== null && !isNaN(v));
  if (!scores.length) return 0;
  return Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100);
};

/** Average similarity_score from product similar_claims rows */
const avgProductScore = (simRows = []) => {
  const scores = simRows
    .map(r => r.similarity_score ?? r.calculated_similarity_score ?? null)
    .filter(v => v !== null && !isNaN(v));
  if (!scores.length) return 0;
  return Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100);
};

/**
 * True for any infringement record that represents a PATENT match,
 * regardless of which claim-scoring shape it carries:
 *  - legacy: infringements[] rows with { ref_claim, calculated_similarity_score }
 *  - current: similar_claims[] rows with { ref_claim_index, ref_claim_flag, similarity_score }
 */
const isPatentRecord = (inf) =>
  Boolean(inf.case_id) && (
    (Array.isArray(inf.infringements) && inf.infringements.length > 0) ||
    (Array.isArray(inf.similar_claims) && inf.similar_claims.length > 0)
  );

/**
 * Resolves the reference claim TEXT for a single row, regardless of shape.
 * Legacy rows already carry the raw ref_claim string. Current-format rows
 * only carry ref_claim_index, so we look it up in docClaims (the same flat,
 * order-preserving array getClaimRows() already produces).
 */
/**
 * Resolves the reference claim TEXT for a similar_claims-format row using
 * ref_claim_index + ref_claim_flag, against the RAW claims object/array.
 * Legacy infringements[] rows already carry a raw ref_claim string, so
 * those are returned as-is.
 */
const resolveRefClaimText = (claimsObj, row, defaultFlag = 'original') => {
  if (row.ref_claim) return row.ref_claim; // legacy format

  const idx = row.ref_claim_index;
  if (idx === undefined || idx === null || !claimsObj) return null;

  // Flat array of claim strings — no market/documented distinction
  if (Array.isArray(claimsObj)) {
    return claimsObj[idx] ?? null;
  }

  const entry = claimsObj[idx] ?? claimsObj[String(idx)];
  if (!entry) return null;
  if (typeof entry === 'string') return entry;

  const flag = (row.ref_claim_flag || defaultFlag || 'original').toLowerCase();
  if (flag === 'market' || flag === 'market_language') {
    return entry.market_language_claim ?? entry.documented_claim ?? null;
  }
  return entry.documented_claim ?? entry.market_language_claim ?? null;
};
/**
 * Normalizes claim text for comparison purposes only (never for display).
 * ref_claim strings and claim rows are supposed to be the same text, but
 * often pick up small drift — extra/irregular whitespace, smart quotes vs
 * straight quotes, trailing newlines — somewhere in the pipeline (e.g. when
 * claim text is re-serialized during an embedding/scoring step). A byte-exact
 * Map lookup treats any of that as "no match" even though a human would call
 * it the same claim. This collapses whitespace, straightens curly quotes,
 * and lowercases before comparing, so real matches aren't silently dropped
 * over formatting noise.
 */
const normalizeClaim = (s = '') =>
  String(s)
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();


    


// ─── Debug: ref_claim matching diagnostics ─────────────────────────────────

const firstDiffIndex = (a, b) => {
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) if (a[i] !== b[i]) return i;
  return a.length === b.length ? -1 : len;
};
/**
 * Canonical claim-row extraction — the ONLY place this logic lives.
 * PatentMatrix, ProductMatrix, and the debug panel all call this, so
 * they can never silently diverge on which field/format gets compared.
 *
 * - Flat array format: claims ARE just strings — used as-is. There's no
 *   market-language/documented distinction to pick between.
 * - Structured object format: pick documented_claim vs market_language_claim
 *   based on `preference`, since only structured data actually has both.
 */
const getClaimRows = (claimsObj, preference = 'documented') => {
  if (!claimsObj) return [];
  if (Array.isArray(claimsObj)) return claimsObj; // flat format: no preference applies
  return Object.values(claimsObj).map(v => {
    if (typeof v !== 'object' || v === null) return String(v);
    return preference === 'market'
      ? (v.market_language_claim || v.documented_claim || '')
      : (v.documented_claim || v.market_language_claim || '');
  });
};

/**
 * Merges infringement records that share the same key (case_id or
 * product_id) into one, concatenating their `infringements` rows.
 * Prevents the same patent/product from rendering as two separate
 * columns (and double-counting matches) if it appears more than once
 * in rawInfringements.
 */
const mergeByKey = (list, keyField) => {
  const map = new Map();
  list.forEach(inf => {
    const key = inf[keyField];
    if (!key) return;
    if (!map.has(key)) {
      //map.set(key, { ...inf, infringements: [...(inf.infringements || [])] });
      map.set(key, {
        ...inf,
        infringements: [...(inf.infringements || [])],
        similar_claims: [...(inf.similar_claims || [])],   // ← added
      });
    } else {
      map.get(key).infringements.push(...(inf.infringements || []));
      map.get(key).similar_claims.push(...(inf.similar_claims || []));  // ← added
    }
  });
  return [...map.values()];
};
//const debugRefClaimMatching = (claims, infringements) => {
const debugRefClaimMatching = (claims, infringements, claimsObj, defaultFlag = 'original') => {
  const normClaims = claims.map(c => ({ raw: c, norm: normalizeClaim(c) }));
  const rows = infringements.flatMap(inf => {
    const arr = inf.infringements || inf.similar_claims || [];
    const entryId = inf.product_id || inf.case_id || inf.entry_id || 'unknown';
    return arr.map(r => ({ ...r, _entryId: entryId }));
  });

  let matched = 0;
  let skipped = 0;
  const unmatched = [];

  rows.forEach(row => {
    //const ref = row.ref_claim;
    //if (!ref) return;

     // Resolve the same way the real matrices do — handles both the legacy
    // ref_claim string AND the current ref_claim_index + ref_claim_flag shape.
    // Without this, current-format rows were silently skipped (counted as
    // neither matched nor unmatched), producing a misleading
    // "Matched: 0/N, Unmatched: 0" readout even when the real UI has ticks.
    const ref = resolveRefClaimText(claimsObj ?? claims, row, defaultFlag);
    if (!ref) { skipped++; return; }

    const normRef = normalizeClaim(ref);
    const hit = normClaims.find(c => c.norm === normRef);
    if (hit) { matched++; return; }

    let best = null, bestScore = -1;
    normClaims.forEach(c => {
      const d = firstDiffIndex(c.norm, normRef);
      const score = d === -1 ? Math.max(c.norm.length, normRef.length) : d;
      if (score > bestScore) { bestScore = score; best = c; }
    });
    unmatched.push({ entryId: row._entryId, ref, normRef, best, diffIndex: bestScore });
  });

  console.log(`✅ Matched: ${matched} / ${rows.length}`);
  console.log(`❌ Unmatched: ${unmatched.length}`);
  console.log(`⏭️ Skipped (no resolvable ref_claim): ${skipped}`);
  unmatched.forEach((u, i) => {
    console.group(`Unmatched #${i + 1} — entry: ${u.entryId}`);
    console.log('ref_claim (raw):        ', JSON.stringify(u.ref));
    console.log('closest claim (raw):    ', JSON.stringify(u.best?.raw));
    console.log('diverge at char index:  ', u.diffIndex);
    if (u.best) {
      const start = Math.max(0, u.diffIndex - 20);
      console.log('ref  around divergence: ', JSON.stringify(u.normRef.slice(start, u.diffIndex + 30)));
      console.log('claim around divergence:', JSON.stringify(u.best.norm.slice(start, u.diffIndex + 30)));
    }
    console.groupEnd();
  });

  return unmatched;
};



// ─── Sub-components ─────────────────────────────────────────────────────────

const CheckIcon = ({ size = 20 }) => (
  <span className="inline-flex items-center justify-center rounded-full bg-press shrink-0" style={{ width: size, height: size }}>
    <svg width={Math.round(size * 0.55)} height={Math.round(size * 0.55)} viewBox="0 0 24 24" fill="none"
      stroke="var(--color-navy)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  </span>
);

// Colour of a % block: below 45 red, above 75 green, otherwise orange
const pctTone = (pct) => {
  if (pct === null || pct === undefined || isNaN(pct)) return '';
  return pct < 45 ? 'tone-red' : pct > 75 ? 'tone-green' : 'tone-orange';
};

const EmptyDot = () => (
  <span className="inline-block h-[1.5px] w-1.75 bg-[#a9b6c9]" />
);

const ScorePill = ({ pct, compact }) => (
  <span className={`block font-semibold ${compact ? 'text-sm' : 'text-lg'} ${pct >= 70 ? 'text-danger' : 'text-ink'}`}>
    {pct}%
  </span>
);

// ─── Shared table shell (now responsive + fixed-page pagination) ───────────
//
// Key changes vs the original:
//  - FIXED PAGE SIZE: always shows PAGE_SIZE (10) match columns at a time,
//    regardless of viewport width or density. Prev/Next buttons in the
//    controls bar move a full page (10 columns) at once — no more
//    pixel/scroll-position-based "however many fit" logic.
//  - Density modes (comfortable / compact) still control column width and
//    font size for readability, but no longer affect how many columns
//    are shown per page.
//  - The claim column stays sticky on the left at all densities.
//  - On narrow screens (<640px) it falls back to a per-claim card list so the
//    table never gets clipped or requires horizontal scrolling on mobile.
//  - The outer wrapper constrains itself to `width: 100%` / `max-width: 100%`
//    / `min-width: 0` so it can never force the parent page layout to
//    overflow horizontally.

// ─── Shared table shell (responsive: cards <640, auto-compact <1024) ───────

const DENSITY = {
  comfortable: { claimCol: 260, matchCol: 100, fontSize: 15 },
  compact:     { claimCol: 200, matchCol: 76,  fontSize: 13 },
};

const PAGE_SIZE = 10;

// Simple hook: tracks viewport width bucket so table + controls can react.
const useViewportBucket = () => {
  const [width, setWidth] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );
  useEffect(() => {
    let raf;
    const onResize = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setWidth(window.innerWidth));
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(raf);
    };
  }, []);
  return width;
};

const MatrixTable = ({ claimRows, matches, getMatchSet, getScore, showScorePerCell = false, claimNumbers = null, renderClaimDetail = null }) => {
  const width = useViewportBucket();
  const claimNo = (rowIdx) => (claimNumbers ? claimNumbers[rowIdx] : rowIdx + 1);

  // Feature popover for one claim row (only used when renderClaimDetail is given)
  const [detail, setDetail] = useState(null);
  const closeTimer = useRef(null);
  const openDetail = (rowIdx, el) => {
    clearTimeout(closeTimer.current);
    const r = el.getBoundingClientRect();
    setDetail({ rowIdx, left: r.left, top: r.top, bottom: r.bottom });
  };
  const keepDetail = () => clearTimeout(closeTimer.current);
  const closeDetail = () => {
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setDetail(null), 150);
  };
  useEffect(() => {
    if (!detail) return undefined;
    const close = () => setDetail(null);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [detail]);
  useEffect(() => () => clearTimeout(closeTimer.current), []);

  const isCards   = width < 640;                 // phones: card list, no table
  const isNarrow  = width >= 640 && width < 1024; // tablets/small laptops
  const isTiny    = width < 420;                  // very small phones

  const [densityOverride, setDensityOverride] = useState(null); // user manual choice
  const autoDensity = isNarrow ? 'compact' : 'comfortable';
  const density = densityOverride || autoDensity;

  const [viewMode, setViewMode] = useState(isCards ? 'cards' : 'table');
  const [page, setPage] = useState(0);
  const [jumpValue, setJumpValue] = useState('');
  const scrollRef = useRef(null);

  const cfg = DENSITY[density];
  const compact = density === 'compact';

  useEffect(() => {
    setViewMode(isCards ? 'cards' : 'table');
  }, [isCards]);

  const totalCols = matches.length;
  const totalPages = Math.max(1, Math.ceil(totalCols / PAGE_SIZE));

  useEffect(() => {
    setPage(p => Math.min(p, totalPages - 1));
  }, [totalPages]);

  const firstVisible = page * PAGE_SIZE;
  const lastVisible = Math.min(totalCols - 1, firstVisible + PAGE_SIZE - 1);

  const visibleMatches = useMemo(
    () => matches.slice(firstVisible, lastVisible + 1),
    [matches, firstVisible, lastVisible]
  );

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollLeft = 0;
  }, [page, density]);

  const goToPage = (p) => setPage(Math.max(0, Math.min(p, totalPages - 1)));
  const goToColumn = (idx) => goToPage(Math.floor(idx / PAGE_SIZE));

  const handleJumpSubmit = (e) => {
    e.preventDefault();
    const n = parseInt(jumpValue, 10);
    if (!isNaN(n) && n >= 1 && n <= totalCols) goToColumn(n - 1);
    setJumpValue('');
  };

  if (!matches.length) {
    return (
      <p className="py-4 text-soft py-4 px-0">
        No matches available for this view.
      </p>
    );
  }

  const atStart = page <= 0;
  const atEnd = page >= totalPages - 1;
  const showNav = totalPages > 1;

  const thumbWidthPct = Math.max(6, (1 / totalPages) * 100);
  const maxThumbTravelPct = 100 - thumbWidthPct;
  const thumbLeftPct = totalPages > 1 ? (page / (totalPages - 1)) * maxThumbTravelPct : 0;

  // ── Mobile: per-claim card list ──
  if (viewMode === 'cards') {
    return (
      <div className="w-full min-w-0">
        <div className="pb-2">
          <span className="text-xs text-soft">
            {matches.length} match{matches.length !== 1 ? 'es' : ''} per claim
          </span>
        </div>
        {claimRows.map((claim, rowIdx) => {
          const rowMatches = matches
            .map((m) => {
              const set = getMatchSet(m);
              if (!set.has(claim)) return null;
              const score = showScorePerCell && set.get ? set.get(claim) : null;
              return { m, score };
            })
            .filter(Boolean);

          return (
            <div key={rowIdx} className="w-full min-w-0 border-t border-t-line py-4">
              <div className={`flex items-start gap-2 ${rowMatches.length ? 'mb-2' : 'mb-0'}`}>
                <span className="claim-no shrink-0">
                  {claimNo(rowIdx)}
                </span>
                <span className="text-sm text-body leading-[1.5] min-w-0 flex-1 wrap-break-word wrap-anywhere">{claim}</span>
              </div>
              {renderClaimDetail && (
                <details className="mb-2 ml-6.5">
                  <summary className="min-h-11 flex items-center text-xs font-semibold text-navy cursor-pointer">
                    Show features
                  </summary>
                  <div className="overflow-x-auto">{renderClaimDetail(rowIdx)}</div>
                </details>
              )}
              {rowMatches.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 pl-6.5 min-w-0 max-w-full box-border">
                  {rowMatches.map(({ m, score }, i) => (
                    <span key={i} className={`inline-flex max-w-full min-w-0 items-center gap-1.5 overflow-hidden rounded-full px-3 py-1 text-xs font-semibold text-ellipsis whitespace-nowrap ${score !== null && score !== undefined ? pctTone(Math.round(score * 100)) : 'bg-match'}`}>
                      {truncId(m._colId, 12)}
                      {score !== null && score !== undefined && ` · ${Math.round(score * 100)}%`}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-soft mt-0 mr-0 mb-0 ml-6.5 italic">
                  No matches
                </p>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  // ── Tablet / desktop: paginated table ──
  return (
    <div className="w-full min-w-0">

      {/* ── Controls bar ── */}
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-soft whitespace-nowrap">
          {totalCols > 0
            ? isTiny
              ? `${firstVisible + 1}–${lastVisible + 1}/${totalCols}`
              : `Showing ${firstVisible + 1}–${lastVisible + 1} of ${totalCols} columns`
            : 'No columns'}
        </span>

        <div className="flex items-center gap-1.5 flex-wrap gap-y-1.5">
          {showNav && (
            <>
              {!isTiny && (
                <button onClick={() => goToPage(0)} disabled={atStart} aria-label="Jump to first page" className={navBtnStyle(atStart)}>«</button>
              )}
              <button onClick={() => goToPage(page - 1)} disabled={atStart} aria-label="Previous 10 columns" className={navBtnStyle(atStart)}>
                <ChevronLeft size={13} />
                {!isTiny && <span className="text-xs font-semibold">Prev</span>}
              </button>

              <span className="text-xs font-semibold text-soft py-0 px-1 whitespace-nowrap">
                {page + 1}/{totalPages}
              </span>

              <button onClick={() => goToPage(page + 1)} disabled={atEnd} aria-label="Next 10 columns" className={navBtnStyle(atEnd)}>
                {!isTiny && <span className="text-xs font-semibold">Next</span>}
                <ChevronRight size={13} />
              </button>
              {!isTiny && (
                <button onClick={() => goToPage(totalPages - 1)} disabled={atEnd} aria-label="Jump to last page" className={navBtnStyle(atEnd)}>»</button>
              )}

              {!isNarrow && !isTiny && (
                <>
                  <div className="w-px h-4.5 bg-line my-0 mx-1" />
                  <form onSubmit={handleJumpSubmit} className="flex items-center gap-1">
                    <span className="text-xs text-soft">Go to</span>
                    <input
                      type="number"
                      min={1}
                      max={totalCols}
                      value={jumpValue}
                      onChange={(e) => setJumpValue(e.target.value)}
                      placeholder={String(firstVisible + 1)}
                      className="h-9 w-14 rounded-xl border border-edge bg-white px-2 text-xs"
                    />
                    <button type="submit" className={navBtnStyle(false)}>Go</button>
                  </form>
                </>
              )}

              <div className="w-px h-4.5 bg-line my-0 mx-1" />
            </>
          )}

          <button
            onClick={() => setDensityOverride(d => (d === 'compact' ? 'comfortable' : 'compact'))}
            title={compact ? 'Switch to comfortable view' : 'Switch to compact view'}
            className={navBtnStyle(false)}
          >
            {compact ? <ZoomIn size={13} /> : <ZoomOut size={13} />}
            {!isTiny && (
              <span className="text-xs font-semibold">
                {compact ? 'Comfort' : 'Compact'}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* ── Table ── */}
      <div
        ref={scrollRef}
        className="overflow-x-auto w-full max-w-full min-w-0"
      >
        <table className="mx-table" style={{ fontSize: cfg.fontSize, minWidth: `${cfg.claimCol + visibleMatches.length * cfg.matchCol}px` }}>
          <colgroup>
            <col style={{ width: cfg.claimCol }} />
            {visibleMatches.map((_, i) => <col key={i} style={{ width: cfg.matchCol }} />)}
          </colgroup>

          <thead>
            <tr>
              <th className="sticky left-0 z-2 bg-white px-3 py-2.5 text-left align-bottom text-xs font-medium text-soft">
                Claim
              </th>

              {visibleMatches.map((m, mIdx) => {
                const pct = getScore(m);
                return (
                  <th key={m._colKey ?? `${m._colId}-${firstVisible + mIdx}`} className="px-1 py-2 text-center align-bottom text-xs font-medium text-soft">
                    <div className="flex flex-col items-center gap-0.75">
                      <ScorePill pct={pct} compact={compact} />
                      <span title={m._colLabel} className="block overflow-hidden text-ellipsis whitespace-nowrap" style={{ maxWidth: cfg.matchCol - 14 }}>
                        {truncId(m._colId, compact ? 6 : 11)}
                      </span>
                      {m._colSub && !compact && (
                        <span title={m._colSub} className="mx-col-sub">
                          {m._colSub}
                        </span>
                      )}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {claimRows.map((claim, rowIdx) => {
              const isEven = rowIdx % 2 === 0;
              const rowMatchCount = matches.filter(m => getMatchSet(m).has(claim)).length;
              return (
                <tr key={rowIdx}>
                  <td className={`sticky left-0 z-1 bg-white text-left leading-[1.5] ${compact ? 'px-2 py-2' : 'p-3'}`}>
                    <div className="flex items-start gap-1.5">
                      <span className="claim-no shrink-0">
                        {claimNo(rowIdx)}
                      </span>
                      {renderClaimDetail ? (
                        <button
                          type="button"
                          className="mx-claim-btn"
                          aria-expanded={detail?.rowIdx === rowIdx}
                          onMouseEnter={(e) => openDetail(rowIdx, e.currentTarget)}
                          onMouseLeave={closeDetail}
                          onFocus={(e) => openDetail(rowIdx, e.currentTarget)}
                          onBlur={closeDetail}
                          onClick={(e) => (detail?.rowIdx === rowIdx ? setDetail(null) : openDetail(rowIdx, e.currentTarget))}
                          onKeyDown={(e) => { if (e.key === 'Escape') setDetail(null); }}
                        >
                          {trunc(claim, compact ? 40 : 70)}
                        </button>
                      ) : (
                        <span title={claim}>{trunc(claim, compact ? 40 : 70)}</span>
                      )}
                      {rowMatchCount > 0 && (
                        <span className="ml-auto shrink-0 text-xs text-soft">
                          {rowMatchCount} of {totalCols}
                        </span>
                      )}
                    </div>
                  </td>

                  {visibleMatches.map((m, mIdx) => {
                    const set = getMatchSet(m);
                    const isMatched = set.has(claim);
                    const cellScore = showScorePerCell && isMatched ? (set.get ? set.get(claim) : null) : null;
                    return (
                      <td key={m._colKey ?? `${m._colId}-${firstVisible + mIdx}`} className={`mx-cell align-middle ${isMatched ? 'on' : ''} ${cellScore !== null && cellScore !== undefined ? pctTone(Math.round(cellScore * 100)) : ''} ${compact ? 'px-1 py-2' : 'px-1 py-3'}`}>
                        {isMatched ? (
                          <div className="flex flex-col items-center gap-0.5">
                            {cellScore === null && <CheckIcon size={compact ? 16 : 20} />}
                            {cellScore !== null && (
                              <span className="font-semibold">
                                {Math.round(cellScore * 100)}%
                              </span>
                            )}
                          </div>
                        ) : <EmptyDot />}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {detail && renderClaimDetail && createPortal(
        (() => {
          const vw = window.innerWidth, vh = window.innerHeight;
          const width = Math.min(760, vw - 24);
          const below = vh - detail.bottom - 18;
          const above = detail.top - 18;
          const showBelow = below >= 280 || below >= above;
          return (
            <div
              role="dialog"
              aria-label={`Features of claim ${claimNo(detail.rowIdx)}`}
              className="mx-feature-pop"
              onMouseEnter={keepDetail}
              onMouseLeave={closeDetail}
              style={{
                width,
                left: Math.max(12, Math.min(detail.left, vw - width - 12)),
                maxHeight: Math.max(180, showBelow ? below : above),
                ...(showBelow ? { top: detail.bottom + 6 } : { bottom: vh - detail.top + 6 }),
              }}
            >
              <div className="mb-2 text-sm font-semibold text-navy">Claim {claimNo(detail.rowIdx)}</div>
              <p className="mb-3 text-xs leading-[1.55] text-body">{claimRows[detail.rowIdx]}</p>
              {renderClaimDetail(detail.rowIdx)}
            </div>
          );
        })(),
        document.body
      )}

      {showNav && (
        <div className="pt-3">
          <div
            className="relative h-1.5 rounded-sm bg-line cursor-pointer overflow-hidden"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
              const targetPage = Math.round(ratio * (totalPages - 1));
              goToPage(targetPage);
            }}
          >
            <div className="absolute top-0 h-full rounded-sm bg-navy transition-[left] duration-500" style={{ width: `${thumbWidthPct}%`, left: `${thumbLeftPct}%` }} />
          </div>
        </div>
      )}
    </div>
  );
};

const navBtnStyle = (disabled) => `inline-flex min-h-9 items-center gap-1.5 rounded-full bg-press px-3.5 text-xs font-semibold ${disabled ? 'cursor-default opacity-50' : 'cursor-pointer hover:bg-press-hover'}`;

// ─── Product matrix from feature_matrix ──────────────────────────────────────
// Rows   = claims that appear in feature_matrix (ref_claim_index), shown in
//          documented claim from caseData.claims (features come from it).
// Columns= products that have at least one feature row.
// Cell   = one per claim + product (several features never repeat a product),
//          showing the average possible_infringement_percentage of its features.
// Hovering (or focusing / tapping) a claim shows each feature per product.

// Product feature views use the documented claim, because the features in
// feature_matrix are extracted from it. Market language is only a fallback.
const featureClaimText = (claimsObj, idx) => {
  if (!claimsObj) return null;
  const v = Array.isArray(claimsObj) ? claimsObj[idx] : (claimsObj[idx] ?? claimsObj[String(idx)]);
  if (!v) return null;
  if (typeof v === 'string') return v;
  return v.documented_claim || v.market_language_claim || null;
};

// The claim's own feature list (caseData.claims[i].features), or null if it has none.
const claimFeatureList = (claimsObj, idx) => {
  if (!claimsObj || Array.isArray(claimsObj)) return null;
  const v = claimsObj[idx] ?? claimsObj[String(idx)];
  const list = v && typeof v === 'object' && Array.isArray(v.features) ? v.features.filter(Boolean) : [];
  return list.length ? list : null;
};

const buildFeatureModel = (claimsObj, featureRows = [], infringements = []) => {
  // A row counts only when its claim exists and, if that claim lists its
  // features, the row's feature is one of them.
  const featureKeys = new Map();
  const keysFor = (ci) => {
    if (!featureKeys.has(ci)) {
      const list = claimFeatureList(claimsObj, ci);
      featureKeys.set(ci, list ? new Set(list.map(f => normalizeClaim(f))) : null);
    }
    return featureKeys.get(ci);
  };
  const rows = featureRows.filter(r => {
    if (!r || !r.product_id || r.ref_claim_index === undefined || r.ref_claim_index === null) return false;
    const ci = Number(r.ref_claim_index);
    if (isNaN(ci) || !featureClaimText(claimsObj, ci)) return false;
    const keys = keysFor(ci);
    return !keys || keys.has(normalizeClaim(r.feature || ''));
  });

  const claimIdxs = [...new Set(rows.map(r => Number(r.ref_claim_index)))].sort((a, b) => a - b);

  // Product order: as in the case's infringements, then any others from feature_matrix
  const infById = new Map();
  infringements.forEach(inf => { if (inf.product_id && !infById.has(inf.product_id)) infById.set(inf.product_id, inf); });
  const inRows = new Set(rows.map(r => r.product_id));
  const productIds = [
    ...[...infById.keys()].filter(id => inRows.has(id)),
    ...[...inRows].filter(id => !infById.has(id)),
  ];

  // cells: "productId|claimIdx" → Map(normalized feature → row with the highest %)
  const cells = new Map();
  rows.forEach(r => {
    const key = `${r.product_id}|${Number(r.ref_claim_index)}`;
    if (!cells.has(key)) cells.set(key, new Map());
    const fMap = cells.get(key);
    const fKey = normalizeClaim(r.feature || '');
    const prev = fMap.get(fKey);
    if (!prev || Number(r.possible_infringement_percentage ?? 0) > Number(prev.possible_infringement_percentage ?? 0)) {
      fMap.set(fKey, r);
    }
  });

  const avgPct = (list) => list.length
    ? Math.round(list.reduce((a, r) => a + Number(r.possible_infringement_percentage ?? 0), 0) / list.length)
    : 0;

  const columns = productIds.map(pid => {
    const inf = infById.get(pid) || {};
    const allRows = claimIdxs.flatMap(ci => [...(cells.get(`${pid}|${ci}`)?.values() || [])]);
    return {
      _pid: pid,
      _colId: pid,
      _colKey: pid,
      _colLabel: inf.product_name || pid,
      _colSub: (inf.source || '').toUpperCase(),
      _avg: avgPct(allRows),
    };
  });

  // Features of one claim: in the claim's own order when it lists them
  // (features without results show as "–"), otherwise as found in feature_matrix.
  const featuresFor = (ci) => {
    const list = claimFeatureList(claimsObj, ci);
    if (list) {
      const seen = new Set();
      return list
        .map(text => ({ fKey: normalizeClaim(text), text }))
        .filter(f => !seen.has(f.fKey) && seen.add(f.fKey));
    }
    const out = [];
    const seen = new Set();
    productIds.forEach(pid => (cells.get(`${pid}|${ci}`) || new Map()).forEach((row, fKey) => {
      if (!seen.has(fKey)) { seen.add(fKey); out.push({ fKey, text: row.feature || '—' }); }
    }));
    return out;
  };

  return { claimIdxs, columns, cells, avgPct, featuresFor };
};

const FeatureProductMatrix = ({ claimsObj, featureRows, infringements }) => {
  const model = useMemo(
    () => buildFeatureModel(claimsObj, featureRows, infringements),
    [claimsObj, featureRows, infringements]
  );
  const { claimIdxs, columns, cells, avgPct, featuresFor } = model;

  if (!claimIdxs.length || !columns.length) {
    return (
      <p className="py-4 text-soft">
        No product features found for these claims yet. Run infringement analysis to populate this view.
      </p>
    );
  }

  const claimRows = claimIdxs.map(ci => featureClaimText(claimsObj, ci));
  const idxByText = new Map(claimRows.map((t, i) => [normalizeClaim(t), claimIdxs[i]]));
  const cellFor = (pid, claim) => {
    const ci = idxByText.get(normalizeClaim(claim));
    const fMap = ci === undefined ? null : cells.get(`${pid}|${ci}`);
    return fMap ? [...fMap.values()] : null;
  };

  const getMatchSet = (m) => ({
    has: (claim) => Boolean(cellFor(m._pid, claim)),
    get: (claim) => avgPct(cellFor(m._pid, claim) || []) / 100,
  });

  const renderClaimDetail = (rowIdx) => {
    const ci = claimIdxs[rowIdx];
    const cols = columns.filter(c => cells.has(`${c._pid}|${ci}`));
    const features = featuresFor(ci);

    return (
      <table className="mx-feature-table">
        <thead>
          <tr>
            <th scope="col">Feature</th>
            {cols.map(c => <th key={c._pid} scope="col" title={c._colLabel}>{truncId(c._colLabel, 18)}</th>)}
          </tr>
        </thead>
        <tbody>
          {features.map(f => (
            <tr key={f.fKey}>
              <th scope="row">{f.text}</th>
              {cols.map(c => {
                const row = cells.get(`${c._pid}|${ci}`).get(f.fKey);
                if (!row) return <td key={c._pid} className="text-soft">–</td>;
                const yes = row.possible_infringement === true;
                const pct = Math.round(Number(row.possible_infringement_percentage ?? 0));
                return (
                  <td
                    key={c._pid}
                    className={pctTone(pct)}
                    title={[row.inf_claim, row.possible_infringement_justification].filter(Boolean).join('\n\n')}
                  >
                    {yes ? '✓' : '✗'} {pct}%
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    );
  };

  const totalMatches = columns.reduce((n, c) => n + claimIdxs.filter(ci => cells.has(`${c._pid}|${ci}`)).length, 0);

  return (
    <div className="w-full max-w-full min-w-0">
      <MatrixTable
        claimRows={claimRows}
        claimNumbers={claimIdxs.map(ci => ci + 1)}
        matches={columns}
        getMatchSet={getMatchSet}
        getScore={(m) => m._avg}
        showScorePerCell
        renderClaimDetail={renderClaimDetail}
      />
      <p className="mt-4 text-xs text-soft">
        Cell scores = average possible infringement of the claim's features · {totalMatches} claim match{totalMatches !== 1 ? 'es' : ''} across {columns.length} product{columns.length !== 1 ? 's' : ''}. Hover or tap a claim to see each feature.
      </p>
    </div>
  );
};

// ─── Tab: Feature matrix ─────────────────────────────────────────────────────
// Full feature-level view of feature_matrix: one row per feature, grouped by
// claim, one column per product, ✓ / ✗ with possible_infringement_percentage.

const featuresOfClaim = (model, ci) => model.featuresFor(ci);

const FeatureVerdict = ({ row }) => {
  if (!row) return <span className="text-soft">–</span>;
  const yes = row.possible_infringement === true;
  const pct = Math.round(Number(row.possible_infringement_percentage ?? 0));
  return <span className={`fm-verdict ${pctTone(pct)}`}>{yes ? '✓' : '✗'} {pct}%</span>;
};

// Shown in the Product and Feature matrix tabs when there are product
// infringements but feature_matrix is missing after the chart call finished
// (while the chart call runs, PatentDetailPage shows "Building claim matrix…").
const FeatureChartMissing = () => (
  <div className="rounded-xl border border-line bg-tint px-5 py-6 text-center">
    <p className="m-0 mb-1 text-sm font-semibold text-ink">The claim chart for the product matches is not available yet.</p>
    <p className="m-0 text-xs text-soft">It could not be generated this time. Please reload the page or try again later.</p>
  </div>
);

const FeatureMatrix = ({ claimsObj, featureRows, infringements }) => {
  const width = useViewportBucket();
  const model = useMemo(
    () => buildFeatureModel(claimsObj, featureRows, infringements),
    [claimsObj, featureRows, infringements]
  );
  const { claimIdxs, columns, cells } = model;

  if (!claimIdxs.length || !columns.length) return <FeatureChartMissing />;

  const reason = (row) => [row?.inf_claim, row?.possible_infringement_justification].filter(Boolean).join('\n\n');

  // Phones: one card per claim, each feature lists its products
  if (width < 640) {
    return (
      <div className="w-full min-w-0">
        {claimIdxs.map(ci => (
          <div key={ci} className="border-t border-t-line py-4">
            <div className="mb-3 flex items-start gap-2">
              <span className="claim-no shrink-0">{ci + 1}</span>
              <span className="min-w-0 text-sm leading-[1.5] text-body wrap-anywhere">{featureClaimText(claimsObj, ci)}</span>
            </div>
            {featuresOfClaim(model, ci).map(f => (
              <div key={f.fKey} className="fm-card">
                <div className="mb-1.5 text-sm font-semibold text-ink wrap-anywhere">{f.text}</div>
                {columns.map(c => {
                  const row = cells.get(`${c._pid}|${ci}`)?.get(f.fKey);
                  return (
                    <div key={c._pid} className="flex justify-between gap-3 py-0.5 text-xs" title={reason(row)}>
                      <span className="min-w-0 truncate text-soft">{c._colLabel}</span>
                      <span className="shrink-0 font-semibold"><FeatureVerdict row={row} /></span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 overflow-x-auto">
      <table className="fm-table" style={{ minWidth: 560 + columns.length * 110 }}>
        <thead>
          <tr>
            <th scope="col" className="w-14">Claim</th>
            <th scope="col" className="w-[28%]">Claim text</th>
            <th scope="col" className="w-[24%]">Feature</th>
            {columns.map(c => (
              <th key={c._pid} scope="col" className="fm-prod" title={c._colLabel}>{truncId(c._colId, 14)}</th>
            ))}
          </tr>
        </thead>
        {claimIdxs.map(ci => {
          const feats = featuresOfClaim(model, ci);
          return (
            <tbody key={ci}>
              {feats.map((f, k) => (
                <tr key={f.fKey}>
                  {k === 0 && (
                    <>
                      <th scope="rowgroup" rowSpan={feats.length} className="fm-no">{ci + 1}</th>
                      <td rowSpan={feats.length} className="fm-claim">{featureClaimText(claimsObj, ci)}</td>
                    </>
                  )}
                  <th scope="row" className="fm-feature">{f.text}</th>
                  {columns.map(c => {
                    const row = cells.get(`${c._pid}|${ci}`)?.get(f.fKey);
                    const cls = !row ? '' : pctTone(Math.round(Number(row.possible_infringement_percentage ?? 0)));
                    return (
                      <td key={c._pid} className={`fm-cell ${cls}`} title={reason(row)}>
                        <FeatureVerdict row={row} />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          );
        })}
      </table>
      <p className="mt-4 text-xs text-soft">
        ✓ possible infringement · ✗ not found · – no data. Hover a result to see the reason.
      </p>
    </div>
  );
};

// ─── Tab: Legacy (original ClaimsMatrix behaviour) ───────────────────────────
// Matches ref_claim strings from either format against displayClaims strings.
// NOTE: The "Coverage" tab that renders this component has been commented out
// below (see the `tabs` array and the tab-content section in ClaimsMatrix).
// LegacyMatrix itself is left intact/unused so it can be re-enabled easily.

const LegacyMatrix = ({ displayClaims, potentialMatches }) => {
  const refClaimSets = potentialMatches.reduce((acc, match) => {
    const refs = (match.similarClaims || [])
      .map(sc => sc.ref_claim)
      .filter(Boolean);
    acc[match.id] = new Set(refs);
    return acc;
  }, {});

  const getMatchScore = (match) => {
    const matched = displayClaims.filter(c => refClaimSets[match.id]?.has(c)).length;
    return displayClaims.length ? Math.round((matched / displayClaims.length) * 100) : 0;
  };

  if (!potentialMatches.length || !displayClaims.length) {
    return (
      <p className="py-4 text-soft">
        No legacy match data available.
      </p>
    );
  }

  const enriched = potentialMatches.map((m, idx) => ({
    ...m,
    _colId: m.id || m.title || `match-${idx}`,
    _colLabel: m.title,
    _colSub: m.type?.toUpperCase(),
  }));

  return (
    <div className="w-full max-w-full min-w-0 box-border">
      <MatrixTable
        claimRows={displayClaims}
        matches={enriched}
        getMatchSet={(m) => refClaimSets[m.id] || new Set()}
        getScore={(m) => getMatchScore(potentialMatches.find(pm => pm.id === m.id) || m)}
      />
    </div>
  );
};

// ─── Tab: Patent matrix ──────────────────────────────────────────────────────
// Uses documented_claim (original patent language) vs patent infringements
// that carry infringements[].ref_claim + calculated_similarity_score.
const PatentMatrix = ({ claimsObj, infringements }) => {
  // claimsObj may be array of strings OR object {"0":{documented_claim,...}}
  const docClaims = getClaimRows(claimsObj, 'documented');

  /*const patentMatches = infringements.filter(
    inf => inf.case_id && Array.isArray(inf.infringements) && inf.infringements.length > 0
  );*/
  /*const patentMatches = mergeByKey(                       // ← wrap here
    infringements.filter(
      inf => inf.case_id && Array.isArray(inf.infringements) && inf.infringements.length > 0
    ),
    'case_id'
  );*/
  const patentMatches = mergeByKey(
    infringements.filter(isPatentRecord),   // ← was the inline case_id/infringements check
    'case_id'
  );

  if (!patentMatches.length) {
    return (
      <p className="py-4 text-soft">
        No patent infringement matches with embedding scores found yet. Run analysis to populate this view.
      </p>
    );
  }

  // Build a Map<normalized ref_claim → calculated_similarity_score> per match.
  // Keyed on normalizeClaim() rather than the raw string so minor whitespace/
  // quote drift between ref_claim and the claim row doesn't cause a silent
  // "no match" (see normalizeClaim's comment above for why this matters).
  const buildScoreMap = (inf) => {
    const map = new Map();
    const hasSimilarClaims = Array.isArray(inf.similar_claims) && inf.similar_claims.length > 0;
    const rows = hasSimilarClaims ? inf.similar_claims : (inf.infringements || []);

    rows.forEach(row => {
      const refText = resolveRefClaimText(claimsObj, row, 'original');
      if (!refText) return;
      const key   = normalizeClaim(refText);
      const score = row.similarity_score ?? row.calculated_similarity_score ?? 0;
      const existing = map.get(key) ?? 0;
      map.set(key, Math.max(existing, score));
    });
    return map;
  };

  /*const enriched = patentMatches.map((inf, idx) => ({
    ...inf,
    _colId: inf.case_id ? `${inf.case_id}-${idx}` : `patent-${idx}`,
    _colIdLabel: inf.case_id || `patent-${idx}`,
    _colLabel: inf.entry_title || inf.title || inf.case_id,
    _colSub: (inf.source || '').toUpperCase(),
    _scoreMap: buildScoreMap(inf),
  })).map(m => ({ ...m, _colId: m._colIdLabel })); // keep display id readable; uniqueness handled via row index in keys
*/
const enriched = patentMatches.map((inf, idx) => ({
  ...inf,
  _colId: inf.case_id || `patent-${idx}`,     // display label (can repeat)
  _colKey: inf.case_id ? `${inf.case_id}-${idx}` : `patent-${idx}`, // always unique
  _colLabel: inf.entry_title || inf.title || inf.case_id,
  _colSub: (inf.source || '').toUpperCase(),
  _scoreMap: buildScoreMap(inf),
}));
  // getMatchSet returns a normalization-aware wrapper: MatrixTable calls
  // .has(claim) / .get(claim) with the RAW claim row text, so this normalizes
  // that query the same way the map's keys were normalized when built.
  const getMatchSet = (m) => ({
    has: (claim) => m._scoreMap.has(normalizeClaim(claim)),
    get: (claim) => m._scoreMap.get(normalizeClaim(claim)),
  });

  //const getScore = (m) => avgPatentScore([...(m.infringements || []), ...(m.similar_claims || [])]);
  const getScore = (m) => {
    const hasSimilarClaims = Array.isArray(m.similar_claims) && m.similar_claims.length > 0;
    return avgPatentScore(hasSimilarClaims ? m.similar_claims : (m.infringements || []));
  };

  const totalMatches = docClaims.reduce((count, claim) =>
    count + enriched.filter(m => m._scoreMap.has(normalizeClaim(claim))).length, 0);

  return (
    <div className="w-full max-w-full min-w-0">
      <MatrixTable
        claimRows={docClaims}
        matches={enriched}
        getMatchSet={getMatchSet}
        getScore={getScore}
        showScorePerCell
      />
      {/*<p style={{
        fontSize: 10, color: 'var(--ink3)', fontFamily: "'Inconsolata', monospace",
        textTransform: 'uppercase', letterSpacing: '0.08em',
        marginTop: 8, paddingLeft: 4, paddingRight: 4,
        whiteSpace: 'normal', wordBreak: 'break-word', overflowWrap: 'anywhere',
      }}>
        Cell scores = embedding cosine similarity · {totalMatches} claim-match pair{totalMatches !== 1 ? 's' : ''} across {patentMatches.length} patent{patentMatches.length !== 1 ? 's' : ''}
      </p>*/}

      <p className="mt-4 flex items-center gap-2 text-xs text-soft">
  <span>
    Cell scores = similarity strength · {totalMatches} claim match{totalMatches !== 1 ? 'es' : ''} found across {patentMatches.length} patent{patentMatches.length !== 1 ? 's' : ''}
  </span>
  <span
    title="Each row is a claim from your patent. A checkmark in a column means our analysis found that claim's language closely matching a claim in that competing patent. The percentage shows how similar the two claims are, scored by AI comparison of their wording — the higher the percentage, the closer the overlap."
    className="inline-flex items-center justify-center size-4.5 rounded-full border border-soft text-[11px] text-soft font-semibold cursor-help shrink-0"
  >
    ?
  </span>
</p>
    </div>
  );
};

// ─── Tab: Product matrix ─────────────────────────────────────────────────────
// Uses market_language_claim vs product infringements similar_claims[].ref_claim.
// NOTE: now that product similar_claims rows carry a ref_claim (the exact
// claim text they were compared against), we match claim-to-claim exactly
// the same way PatentMatrix does — no more rank/index guessing.
//
// FALLBACK FOR OLD/FLAT CLAIMS FORMAT: when claims come in as a plain array
// of strings (the old format — no market_language_claim/documented_claim
// object structure), there's no "market language" to extract. Rather than
// blocking the whole tab with a "not available" message even when real
// product matches exist, we fall back to matching ref_claim directly against
// that flat claim-string array — identical in spirit to how the very first
// ClaimsMatrix version (and PatentMatrix's docClaims) always worked: direct
// ref_claim → claim-string matching, no market-language distinction needed.

// Old product matrix (market claims from similar_claims). No longer shown:
// product matches always use feature_matrix now. Kept for reference.
const ProductMatrix = ({ claimsObj, infringements }) => {
  const isObjClaims = !Array.isArray(claimsObj) && typeof claimsObj === 'object' && claimsObj !== null;

  const marketClaimRows = getClaimRows(claimsObj, 'market');
  const usingMarketLanguage = isObjClaims;

  const productMatches = mergeByKey(
    infringements.filter(
      inf => inf.product_id && Array.isArray(inf.similar_claims) && inf.similar_claims.length > 0
    ),
    'product_id'
  );

  // ── Pull in "original"-flagged parent claims ─────────────────────────
  // A similar_claims row with ref_claim_flag === 'original' means the
  // product was matched against the DOCUMENTED (original) claim language
  // for that ref_claim_index, not the market-language version. That
  // documented text won't be in marketClaimRows, so without this it would
  // score-match in buildProductScoreMap but never have a row to land on.
  // We resolve it and append it once, at the very end of the claim list.
  const seenNormalized = new Set(marketClaimRows.map(c => normalizeClaim(c)));
  const extraOriginalClaimRows = [];

  productMatches.forEach(inf => {
    (inf.similar_claims || []).forEach(row => {
      const flag = (row.ref_claim_flag || '').toLowerCase();
      if (flag !== 'original') return;

      const docClaimText = resolveRefClaimText(claimsObj, row, 'original');
      if (!docClaimText) return;

      const norm = normalizeClaim(docClaimText);
      if (seenNormalized.has(norm)) return; // already a row, or already added
      seenNormalized.add(norm);
      extraOriginalClaimRows.push(docClaimText);
    });
  });

  const claimRows = [...marketClaimRows, ...extraOriginalClaimRows];

  if (!claimRows.length) {
    return (
      <p className="py-4 text-soft">
        No claims available to match against.
      </p>
    );
  }

  if (!productMatches.length) {
    return (
      <p className="py-4 text-soft">
        No product matches found. Run infringement analysis to populate this view.
      </p>
    );
  }

  const buildProductScoreMap = (inf) => {
    const map = new Map();
    (inf.similar_claims || []).forEach(row => {
      const refText = resolveRefClaimText(claimsObj, row, 'market');
      if (!refText) return;
      const key   = normalizeClaim(refText);
      const score = row.similarity_score ?? row.calculated_similarity_score ?? 0;
      const existing = map.get(key) ?? 0;
      map.set(key, Math.max(existing, score));
    });
    return map;
  };

  const enriched = productMatches.map((inf, idx) => ({
    ...inf,
    _colId: inf.product_id || `product-${idx}`,
    _colKey: inf.product_id ? `${inf.product_id}-${idx}` : `product-${idx}`,
    _colLabel: inf.product_name || inf.product_id,
    _colSub: (inf.source || '').toUpperCase(),
    _scoreMap: buildProductScoreMap(inf),
  }));

  const getMatchSet = (m) => ({
    has: (claim) => m._scoreMap.has(normalizeClaim(claim)),
    get: (claim) => m._scoreMap.get(normalizeClaim(claim)),
  });

  const getScore = (m) => avgProductScore(m.similar_claims || []);

  const totalMatches = claimRows.reduce((count, c) =>
    count + enriched.filter(m => m._scoreMap.has(normalizeClaim(c))).length, 0);

  return (
    <div className="w-full max-w-full min-w-0">
      <MatrixTable
        claimRows={claimRows}
        matches={enriched}
        getMatchSet={getMatchSet}
        getScore={getScore}
        showScorePerCell
      />
      <p className="mt-4 flex items-center gap-2 text-xs text-soft">
        <span>
          Rows = {usingMarketLanguage ? 'market language' : 'patent claims'}
          {extraOriginalClaimRows.length > 0 && ' + original-language claims'} ·{' '}
          {totalMatches} claim match{totalMatches !== 1 ? 'es' : ''} found across {productMatches.length} product{productMatches.length !== 1 ? 's' : ''}
        </span>
        <span
          title="Each row is a claim from your patent — usually its market-language version. Rows added at the end represent claims matched using their original patent wording instead. A checkmark means our analysis found that claim's language referenced in that product's source material."
          className="inline-flex items-center justify-center size-4.5 rounded-full border border-soft text-[11px] text-soft font-semibold cursor-help shrink-0"
        >
          ?
        </span>
      </p>
    </div>
  );
};

// ─── Main component ──────────────────────────────────────────────────────────

const ClaimsMatrix = ({ displayClaims, potentialMatches, rawClaimsObj, rawInfringements = [], featureMatrix }) => {
  // Product rows from feature_matrix (filled once the infringement-chart API has run)
  const featureRows = useMemo(() => (Array.isArray(featureMatrix) ? featureMatrix : []), [featureMatrix]);
  const hasFeatureRows = featureRows.some(r => r && r.product_id);
  // Coverage (legacy) tab commented out. No hardcoded default tab anymore —
  // whichever tab(s) actually have data drive what's shown (see resolvedTab
  // below), so a case with ONLY product matches shows Product matrix straight
  // away, and a case with ONLY patent matches shows Patent matrix straight
  // away, with no tab bar and no manual switching needed.
  const [activeTab, setActiveTab] = useState(null);

 // ── Debug: log ref_claim match/mismatch diagnostics whenever data changes ──
  // Runs the SAME extraction (getClaimRows) that each real tab uses, split
  // by tab, so this can never silently disagree with what's on screen.
  useEffect(() => {
    if (process.env.NODE_ENV === 'production') return;

   /* const patentInf = rawInfringements.filter(
      inf => inf.case_id && Array.isArray(inf.infringements) && inf.infringements.length > 0
    );*/
    const patentInf = rawInfringements.filter(isPatentRecord);
   /* const productInf = rawInfringements.filter(
      inf => inf.product_id && Array.isArray(inf.similar_claims)
    );*/

   const productInf = rawInfringements.filter(
    inf => inf.product_id && Array.isArray(inf.similar_claims) && inf.similar_claims.length > 0
  );

    if (patentInf.length) {
      console.log('── Patent tab ──');
     // debugRefClaimMatching(getClaimRows(rawClaimsObj ?? displayClaims, 'documented'), patentInf);
     debugRefClaimMatching(getClaimRows(rawClaimsObj ?? displayClaims, 'documented'), patentInf, rawClaimsObj ?? displayClaims, 'original');
    }
    if (productInf.length) {
      console.log('── Product tab ──');
      //debugRefClaimMatching(getClaimRows(rawClaimsObj ?? displayClaims, 'market'), productInf);
      debugRefClaimMatching(getClaimRows(rawClaimsObj ?? displayClaims, 'market'), productInf, rawClaimsObj ?? displayClaims, 'market');
     
    }
  }, [rawClaimsObj, displayClaims, rawInfringements]);


  // Determine which tabs have data
  const hasLegacy = potentialMatches?.length > 0 && displayClaims?.length > 0;

  /*const hasPatentTab = rawInfringements.some(
    inf => inf.case_id && Array.isArray(inf.infringements) && inf.infringements.length > 0
  );*/

  const hasPatentTab = rawInfringements.some(isPatentRecord);

  //const hasProductTab = rawInfringements.some(inf => inf.product_id && Array.isArray(inf.similar_claims));
  //const hasProductTab = rawInfringements.some(inf => inf.product_id && Array.isArray(inf.infringements));
  // Product tabs show whenever there are product infringements; their data
  // comes from feature_matrix (a message shows if it is missing).
  const hasProductTab = hasFeatureRows || rawInfringements.some(inf => inf.product_id);
  // NOTE: hasObjClaims is no longer required to *show* the Product tab —
  // ProductMatrix already renders its own "market language only available…"
  // message internally when claims aren't in structured object form. Gating
  // tab visibility on it too meant a product-only case with flat claims fell
  // through to the Patent tab's "no patent matches" message instead, which
  // was confusing and hid the real (product) data.
  const hasObjClaims = rawClaimsObj && !Array.isArray(rawClaimsObj) && typeof rawClaimsObj === 'object';

  // Total count for header badge
  /*const totalMatches = (() => {
    if (!displayClaims?.length || !potentialMatches?.length) return 0;
    const refClaimSets = potentialMatches.reduce((acc, m) => {
      acc[m.id] = new Set((m.similarClaims || []).map(sc => sc.ref_claim).filter(Boolean));
      return acc;
    }, {});
    return displayClaims.reduce((count, c) =>
      count + potentialMatches.filter(m => refClaimSets[m.id]?.has(c)).length, 0);
  })();*/

  if (!hasLegacy && !hasPatentTab && !hasProductTab) return null;

  const tabs = [
  // Coverage tab (ref_claim match) — commented out per request.
  // hasLegacy   && { key: 'legacy',   label: 'Coverage',        sub: 'ref_claim match' },
  hasProductTab && {
    key: 'product',
    label: 'Product matrix',
    //sub: hasObjClaims ? 'market language' : 'original language',
  },
  hasProductTab && { key: 'feature', label: 'Feature matrix' },
  hasPatentTab  && { key: 'patent',  label: 'Patent matrix' },
].filter(Boolean);

  // Pick whichever tab actually has data: prefer the user's manual selection
  // if it's still valid, otherwise fall back to the first (only) available
  // tab. This is what makes a patent-only or product-only case render its
  // single matrix directly, with no tab bar shown (see tabs.length > 1 below).
  const resolvedTab = tabs.find(t => t.key === activeTab)?.key || tabs[0]?.key || null;

  // Total count for header badge — now reflects the ACTUAL resolved tab's
// real match data (rawInfringements), not the unrelated legacy
// potentialMatches/displayClaims props.
const totalMatches = useMemo(() => {
  if (resolvedTab === 'patent') {
    const docClaims = getClaimRows(rawClaimsObj ?? displayClaims, 'documented');
    const patentInf = mergeByKey(rawInfringements.filter(isPatentRecord), 'case_id');

    const maps = patentInf.map(inf => {
      const set = new Set();
      const hasSimilarClaims = Array.isArray(inf.similar_claims) && inf.similar_claims.length > 0;
      const rows = hasSimilarClaims ? inf.similar_claims : (inf.infringements || []);
      rows.forEach(row => {
        const refText = resolveRefClaimText(rawClaimsObj ?? displayClaims, row, 'original');
        if (refText) set.add(normalizeClaim(refText));
      });
      return set;
    });
    return docClaims.reduce((count, c) =>
      count + maps.filter(s => s.has(normalizeClaim(c))).length, 0);
  }

    if (resolvedTab === 'feature') {
    const m = buildFeatureModel(rawClaimsObj ?? displayClaims, featureRows, rawInfringements);
    let n = 0;
    m.cells.forEach(fMap => fMap.forEach(row => { if (row.possible_infringement === true) n++; }));
    return n;
  }

    if (resolvedTab === 'product' && hasFeatureRows) {
    const { claimIdxs, columns, cells } = buildFeatureModel(rawClaimsObj ?? displayClaims, featureRows, rawInfringements);
    return columns.reduce((n, c) => n + claimIdxs.filter(ci => cells.has(`${c._pid}|${ci}`)).length, 0);
  }

    // Product tab without feature_matrix shows a message, so no matches.
    if (resolvedTab === 'product' && !hasFeatureRows) return 0;

    if (resolvedTab === 'product') {
    const marketClaimRows = getClaimRows(rawClaimsObj ?? displayClaims, 'market');
    const productInf = mergeByKey(
      rawInfringements.filter(
        inf => inf.product_id && Array.isArray(inf.similar_claims) && inf.similar_claims.length > 0
      ),
      'product_id'
    );

    // Mirror ProductMatrix's extra "original"-flagged parent-claim rows
    const seenNormalized = new Set(marketClaimRows.map(c => normalizeClaim(c)));
    const extraRows = [];
    productInf.forEach(inf => {
      (inf.similar_claims || []).forEach(row => {
        const flag = (row.ref_claim_flag || '').toLowerCase();
        if (flag !== 'original') return;
        const docText = resolveRefClaimText(rawClaimsObj ?? displayClaims, row, 'original');
        if (!docText) return;
        const norm = normalizeClaim(docText);
        if (seenNormalized.has(norm)) return;
        seenNormalized.add(norm);
        extraRows.push(docText);
      });
    });
    const claimRows = [...marketClaimRows, ...extraRows];

    const maps = productInf.map(inf => {
      const set = new Set();
      (inf.similar_claims || []).forEach(row => {
        const refText = resolveRefClaimText(rawClaimsObj ?? displayClaims, row, 'market');
        if (refText) set.add(normalizeClaim(refText));
      });
      return set;
    });
    return claimRows.reduce((count, c) =>
      count + maps.filter(s => s.has(normalizeClaim(c))).length, 0);
  }

  return 0;
}, [resolvedTab, rawClaimsObj, displayClaims, rawInfringements, featureRows, hasFeatureRows]);

  return (
    <div className="w-full min-w-0">
      {/* ── Section header ── */}
      <div className="sec-hd">
        <div className="sec-title">Claims coverage matrix</div>

        <div className="sec-hd-right">
          <span className="text-xs text-soft">
            {totalMatches} match{totalMatches !== 1 ? 'es' : ''}
          </span>
        </div>
      </div>

      {/* ── Tab bar ──
          Always rendered, even when there's only one tab. With a single
          matrix type available (e.g. products only, as in the case that
          prompted this), the "tab" still shows as a label so the user can
          see which matrix ("Patent matrix" / "Product matrix") they're
          looking at — it just won't be clickable-away-from since there's
          nothing else to switch to. Previously this was hidden whenever
          tabs.length <= 1, which left a product-only or patent-only matrix
          rendering with no indication of what it was. */}
      {tabs.length > 0 && (
  <div className="pill-tabs -mx-2 mb-4">
    {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`pill-tab${resolvedTab === tab.key ? ' active' : ''} ${tabs.length > 1 ? 'cursor-pointer' : 'cursor-default'}`}
          >
              <span>
                {tab.label}
              </span>
              
            </button>
          ))}
        </div>
      )}

      {/* ── Tab content ── */}
      {/* Coverage (legacy) tab content — commented out per request.
      {resolvedTab === 'legacy' && (
        <LegacyMatrix
          displayClaims={displayClaims}
          potentialMatches={potentialMatches}
        />
      )}
      */}

      {resolvedTab === 'patent' && (
        <PatentMatrix
          claimsObj={rawClaimsObj ?? displayClaims}
          infringements={rawInfringements}
        />
      )}

      {resolvedTab === 'product' && hasFeatureRows && (
        <FeatureProductMatrix
          claimsObj={rawClaimsObj ?? displayClaims}
          featureRows={featureRows}
          infringements={rawInfringements}
        />
      )}

      {resolvedTab === 'feature' && (
        <FeatureMatrix
          claimsObj={rawClaimsObj ?? displayClaims}
          featureRows={featureRows}
          infringements={rawInfringements}
        />
      )}

      {resolvedTab === 'product' && !hasFeatureRows && <FeatureChartMissing />}

    </div>
  );
};

export default ClaimsMatrix;
