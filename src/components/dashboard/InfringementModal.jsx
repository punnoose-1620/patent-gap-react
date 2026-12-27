// ===========================
// FILE: InfringementModal.jsx
// ===========================
// Supports three infringement formats:
//   Patent      → entry_id, entry_title, entry_url, similar_claims
//   Product     → product_id, product_name, product_url, claims, similar_claims (with justification)
//   Nested Case → case_id, infringements[] with { ref_claim, claim, calculated_similarity_score }
// ===========================

import { createPortal } from 'react-dom';
import { X, ExternalLink, Download } from 'lucide-react';
import { useState, useEffect } from 'react';
import { patentApi } from '../../api/patentApi';

const nonblankTitle = (value) => typeof value === 'string' ? value.trim() : '';

const getSimilarityScoreClass = (score) => {
  if (score >= 0.9) return 'high';
  if (score >= 0.7) return 'medium';
  return 'low';
};
const formatSimilarityScore = (score) => `${Math.round(score * 100)}%`;

// ─────────────────────────────────────────────────────────────
// calculateOverlapScore
// Accepts any of these array shapes:
//   • similar_claims[]  → uses item.similarity_score
//   • infringements[]   → uses item.calculated_similarity_score
// Returns a 0–100 integer representing the average score.
// ─────────────────────────────────────────────────────────────
const calculateOverlapScore = (items) => {
  if (!Array.isArray(items) || items.length === 0) return 0;

  const scores = items
    .map((item) =>
      item?.calculated_similarity_score ?? item?.similarity_score ?? null
    )
    .filter((s) => s !== null && !isNaN(s));

  if (scores.length === 0) return 0;

  const average = scores.reduce((sum, s) => sum + s, 0) / scores.length;
  return Math.round(average * 100);
};

// ─────────────────────────────────────────────────────────────
// calculateOverallRisk
// Derives 'high' | 'medium' | 'low' from the average score.
// ─────────────────────────────────────────────────────────────
const calculateOverallRisk = (items) => {
  const score = calculateOverlapScore(items) / 100;
  if (score >= 0.9) return 'high';
  if (score >= 0.7) return 'medium';
  return 'low';
};

// ─────────────────────────────────────────────────────────────
// Resolve the reference claim text for a similar_claims row using
// ref_claim_index (which claim in the main claims collection) and
// ref_claim_flag ('market' → market_language_claim, else documented_claim).
// ─────────────────────────────────────────────────────────────
const getReferenceClaimText = (claimsData, refClaimIndex, refClaimFlag) => {
  if (!claimsData || refClaimIndex === undefined || refClaimIndex === null) return null;

  const claimObj = Array.isArray(claimsData)
    ? claimsData[refClaimIndex]
    : (claimsData[refClaimIndex] ?? claimsData[String(refClaimIndex)]);

  if (claimObj === undefined || claimObj === null) return null;

  // Flat string claims (legacy format) — strip leading "1. " numbering
  if (typeof claimObj === 'string') {
    const parts = claimObj.split('. ');
    return parts.length > 1 ? parts.slice(1).join('. ').trim() : claimObj;
  }

  // Object form: { documented_claim, market_language_claim, claim_type, ... }
  if (typeof claimObj === 'object') {
    if (refClaimFlag === 'market') {
      return claimObj.market_language_claim ?? claimObj.documented_claim ?? null;
    }
    return claimObj.documented_claim ?? claimObj.market_language_claim ?? null;
  }

  return null;
};

// ─────────────────────────────────────────────────────────────
// Normalise caseData.claims (array of strings OR object of
// {documented_claim, market_language_claim}) into a flat display array.
// ─────────────────────────────────────────────────────────────

const getDisplayClaimsList = (claimsData) => {
  if (!claimsData) return [];

  const stripLeadingNumber = (text) => {
    if (typeof text !== 'string') return text;
    const parts = text.split('. ');
    return parts.length > 1 && /^\d+$/.test(parts[0].trim())
      ? parts.slice(1).join('. ').trim()
      : text;
  };

  const values = Array.isArray(claimsData) ? claimsData : Object.values(claimsData);

  return values
    .map((v) => {
      if (typeof v === 'object' && v !== null) {
        return v.documented_claim ?? v.market_language_claim ?? null;
      }
      return typeof v === 'string' ? stripLeadingNumber(v) : null;
    })
    .filter(Boolean);
};

// ─────────────────────────────────────────────────────────────
// Normalise a raw infringement object into a uniform shape.
// ─────────────────────────────────────────────────────────────
const normaliseInfringement = (m) => {
  if (!m) return null;

  const hasSimilarClaims = Array.isArray(m.similar_claims) && m.similar_claims.length > 0;
  const hasNestedInfringements = Boolean(m.case_id) && Array.isArray(m.infringements) && m.infringements.length > 0;

  // Nested-case format — has case_id + its own infringements[].
  // Only used when there's no similar_claims data to prefer.
  if (hasNestedInfringements && !hasSimilarClaims) {
    return {
      type:          'patent',
      title:         nonblankTitle(m.entry_title) || nonblankTitle(m.title) || `Case ${m.case_id}`,
      id:            m.case_id,
      url:           m.document_urls?.[0] || m.entry_url || m.url || null,
      source:        m.source || 'unknown',
      score:         calculateOverlapScore(m.infringements),
      riskLevel:     calculateOverallRisk(m.infringements),
      similarClaims: m.infringements,
      sameAsPatent:  m.same_as_patent || false,
      _isNestedCase: true,
    };
  }
  const isProduct = Boolean(m.product_id);

  if (isProduct) {
    return {
      type:          'product',
      title:         m.product_name || 'Untitled Product',
      id:            m.product_id   || 'N/A',
      url:           m.product_url  || null,
      source:        m.source       || 'unknown',
      score:         calculateOverlapScore(m.similar_claims),
      riskLevel:     calculateOverallRisk(m.similar_claims),
      similarClaims: m.similar_claims || [],
      productClaims: m.claims        || [],
    };
  }

  return {
    type:          'patent',
    title:         nonblankTitle(m.entry_title) || nonblankTitle(m.title) || 'Untitled',
    id:            m.entry_id   || m.patent || m.case_id || 'N/A',
    url:           m.document_urls?.[0] || m.documents?.[0]?.url || m.entry_url || m.url || null,
    source:        m.source || m.documents?.[0]?.source || 'unknown',
    score:         calculateOverlapScore(m.similar_claims),
    riskLevel:     calculateOverallRisk(m.similar_claims),
    similarClaims: m.similar_claims || [],
    claims: Array.isArray(m.claims) && m.claims.length > 0
        ? m.claims
        : m.similar_claims?.map(c => c.claim).filter(Boolean) ?? [],
    sameAsPatent:  m.same_as_patent || false,
  };
};

// Display only: "Product Claims" / "Patent Claims" block. Click the title to open or close it.
const ClaimsBlock = ({ title, claims, numbered = false, previewCount, showAll, onToggleAll }) => {
  const [open, setOpen] = useState(true);
  const hidden  = claims.length - previewCount;
  const visible = showAll ? claims : claims.slice(0, previewCount);

  return (
    <div className="_im_claims">
      <button
        type="button"
        className="_im_claims_hd"
        aria-expanded={open}
        onClick={() => setOpen(prev => !prev)}
      >
        <span className="text-sm font-semibold text-ink">
          {title} <span className="font-normal text-soft">({claims.length})</span>
        </span>
        <span className="_im_claims_toggle">
          {open ? 'Hide' : 'Show'}
          <svg
            width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true"
            stroke="currentColor" strokeWidth="2.5"
            strokeLinecap="round" strokeLinejoin="round"
            className={`transition-transform ${open ? 'rotate-180' : 'rotate-0'}`}
          >
            <polyline points="6 9 12 15 18 9"/>
          </svg>
        </span>
      </button>

      {open && (
        <div className="_im_claims_bd">
          {visible.map((c, i) => (
            <p key={i} className="_im_claim">
              {numbered && (
                <span className="font-semibold text-navy mr-1.5">{i + 1}.</span>
              )}
              {c}
            </p>
          ))}
          {hidden > 0 && (
            <button type="button" className="_im_claims_showmore" onClick={onToggleAll}>
              {showAll ? 'Show fewer claims' : `+ ${hidden} more claim${hidden !== 1 ? 's' : ''}`}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

const InfringementModal = ({
  match,
  patentNumber,
  caseId,
  infringementId,
  onClose,
}) => {
  

  const [caseData,     setCaseData]     = useState(null);
  const [normInfData,  setNormInfData]  = useState(null);
  const [sameAsPatent, setSameAsPatent] = useState(false);
  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState(null);

  const [exporting,   setExporting]   = useState(false);
  const [exportError, setExportError] = useState(null);

  const PATENT_CLAIMS_PREVIEW_COUNT = 3; // how many claims show before "View all"

  
  const [patentClaimsExpanded, setPatentClaimsExpanded] = useState(false); // collapsed by default

  // Close on Escape
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  // Lock body scroll
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);

  // Fetch + normalise
  useEffect(() => {
    if (!caseId || !infringementId) return;
    let active = true;
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      setSameAsPatent(false);
      try {
        const fetchedCase = await patentApi.getCaseById(caseId);
        if (!active) return;
        setCaseData(fetchedCase);

        const found = (fetchedCase.infringements || []).find(
          (inf) =>
            inf.entry_id    === infringementId ||
            inf.product_id  === infringementId ||
            inf.case_id     === infringementId
        );

        const normalised = normaliseInfringement(found);
        setNormInfData(normalised);

        // Same-patent check only for non-nested patent type
        if (found && normalised?.type === 'patent' && !normalised?._isNestedCase) {
          if (found.same_as_patent) {
            setSameAsPatent(true);
          } else {
            const caseTitle = nonblankTitle(fetchedCase.title);
            const matchTitle = nonblankTitle(found.entry_title) || nonblankTitle(found.title);
            if (caseTitle && matchTitle) {
              const isSame = await patentApi.checkSamePatent(caseTitle, matchTitle);
              if (active) setSameAsPatent(isSame);
            }
          }
        }
      } catch (err) {
        if (active) {
          console.error('Error loading infringement details:', err);
          setError(err?.message || 'Unknown error');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchData();
    return () => { active = false; };
  }, [caseId, infringementId]);

  if (!match) return null;

  // ── Derived display values ──
  const isProduct  = normInfData ? normInfData.type === 'product' : match.type === 'product';
  const isNested   = normInfData?._isNestedCase || false;
  const title      = normInfData?.title   || match.title || 'Infringement Details';
  const entryId    = normInfData?.id      || match.id    || 'N/A';
  const source     = normInfData?.source  || match.source || (isProduct ? 'Amazon' : 'Google Patents');
  const entryUrl   = normInfData?.url     || match.url   || null;
  console.log('Derived entryUrl:', entryUrl);
  //const caseLabel  = caseId ? (caseId.split('_')[1] || caseId) : (patentNumber || 'N/A');
  const caseLabel = caseId
  ? (String(caseId).split('_').pop() || caseId)
  : (patentNumber || 'N/A');

  // ── Score, risk & badge — always derived from the calculated average ──
  // normInfData.score is the 0-100 average computed by calculateOverlapScore.
  // Falls back to match.score only while the API fetch is still in flight.
  const scoreNum   = normInfData?.score     ?? match.score     ?? 0;
  const riskLevel  = normInfData?.riskLevel ?? match.riskLevel ?? 'low';
  const isHigh     = riskLevel === 'high';
  const isMedium   = riskLevel === 'medium';
  const riskColor  = isHigh ? 'var(--color-danger)' : isMedium ? 'var(--color-warn)' : 'var(--color-navy)';
  const riskBg     = isHigh ? 'var(--color-danger-tint)' : isMedium ? 'var(--color-gold-tint)' : 'var(--color-press)';

  // Product claims
  const productClaims = normInfData?.productClaims || match.claims || [];

  //Patent claims (for patent-type infringements)
  const matchedPatentClaimsList = getDisplayClaimsList(normInfData?.claims || match.claims);


    const handleExport = async () => {
    if (!caseId || !infringementId || exporting) return;

    setExporting(true);
    setExportError(null);

    try {
      const kind = isProduct ? 'product' : 'patent';
      const { blob, filename } = await patentApi.exportSingleInfringementReport(
        caseId,
        infringementId,
        kind
      );

      const ext = blob.type.includes('pdf') ? 'pdf'
                : blob.type.includes('wordprocessingml') ? 'docx'
                : 'pdf'; // change the default to match your backend
      const fallbackName = `infringement-report_${caseLabel}_${entryId}.${ext}`;

      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = filename || fallbackName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => window.URL.revokeObjectURL(downloadUrl), 1000);
    } catch (err) {
      console.error('Export failed:', err);
      setExportError(err?.message || 'Failed to export report');
    } finally {
      setExporting(false);
    }
  };


  // ── Build claim chart rows ──
  const claimRows = (() => {
    const similarClaims = normInfData?.similarClaims || match.similarClaims || [];

    // Nested-case format: { ref_claim, claim, calculated_similarity_score }
    if (isNested) {
      return similarClaims.map((row, index) => ({
        claimNumber:     index + 1,
        yourClaim:       row.ref_claim   || '—',
        similarClaim:    row.claim       || null,
        similarityScore: row.calculated_similarity_score ?? null,
        urlToClaim:      row.url_to_claim || null,
        justification:   null,
      }));
    }

   /* if (isProduct) {
      return similarClaims.map((sc, index) => ({
        claimNumber:     index + 1,
        yourClaim:       productClaims[index] || '—',
        similarClaim:    sc.claim             || null,
        similarityScore: sc.similarity_score  ?? null,
        urlToClaim:      sc.url_to_claim      || null,
        justification:   sc.justification     || null,
      }));
    } else {
      // Patent: zip caseData.claims with similar_claims
      const patentClaims = caseData?.claims || [];
      if (!patentClaims.length) return [];
      return patentClaims.map((claim, index) => {
        const sc    = similarClaims[index] || null;
        const parts = claim.split('. ');
        const text  = parts.length > 1 ? parts.slice(1).join('. ').trim() : claim;
        return {
          claimNumber:     index + 1,
          yourClaim:       text,
          similarClaim:    sc?.claim            || null,
          similarityScore: sc?.similarity_score ?? null,
          urlToClaim:      sc?.url_to_claim     || null,
          justification:   null,
        };
      });
    }*/

if (isProduct) {
  return similarClaims.map((sc, index) => {
    const refClaim = getReferenceClaimText(caseData?.claims, sc?.ref_claim_index, sc?.ref_claim_flag);
    return {
      claimNumber:     index + 1,
      yourClaim:       refClaim ?? productClaims[index] ?? '—', // fallback for old rows without ref_claim_index
      similarClaim:    sc.claim             || null,
      similarityScore: sc.similarity_score  ?? null,
      urlToClaim:      sc.url_to_claim      || null,
      justification:   sc.justification     || null,
    };
  });
/*} else {
  // Patent: resolve each row's reference claim via ref_claim_index/ref_claim_flag
  const patentClaims = caseData?.claims || [];
  return similarClaims.map((sc, index) => {
    const refClaim = getReferenceClaimText(patentClaims, sc?.ref_claim_index, sc?.ref_claim_flag);

    // fallback to old positional zip if this row has no ref_claim_index (legacy data)
    let fallback = '—';
    if (!refClaim && Array.isArray(patentClaims) && patentClaims[index]) {
      const parts = patentClaims[index].split('. ');
      fallback = parts.length > 1 ? parts.slice(1).join('. ').trim() : patentClaims[index];
    }

    return {
      claimNumber:     index + 1,
      yourClaim:       refClaim ?? fallback,
      similarClaim:    sc?.claim            || null,
      similarityScore: sc?.similarity_score ?? null,
      urlToClaim:      sc?.url_to_claim     || null,
      justification:   null,
    };
  });
}*/

} else {
  // Patent: resolve each row's reference claim via ref_claim_index/ref_claim_flag
  const patentClaims = caseData?.claims || [];
  return similarClaims.map((sc, index) => {
    const refClaim = getReferenceClaimText(patentClaims, sc?.ref_claim_index, sc?.ref_claim_flag);

    let fallback = '—';
    if (!refClaim && Array.isArray(patentClaims) && patentClaims[index]) {
      const parts = patentClaims[index].split('. ');
      fallback = parts.length > 1 ? parts.slice(1).join('. ').trim() : patentClaims[index];
    }

    return {
      claimNumber:     index + 1,
      yourClaim:       refClaim ?? fallback,
      similarClaim:    sc?.claim             || null,
      similarityScore: sc?.similarity_score  ?? null,
      urlToClaim:      sc?.url_to_claim      || null,
      justification:   sc?.justification     || null,   // ← was hardcoded null
    };
  });
}
      
  })();

  // ─── JSX ─────────────────────────────────────────────────────────────────
  const content = (
    <>

      {/* Backdrop */}
      <div className="_im_bd" onClick={onClose} aria-hidden="true" />

      {/* Panel */}
      <div
        className={`_im_panel edge-${isHigh ? 'high' : isMedium ? 'medium' : 'low'}`}
        role="dialog"
        aria-modal="true"
        aria-label="Infringement Details"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── HEADER ── */}
        <div className="_im_hd">
          <div className="flex items-start gap-3">
            <div className="flex-1 min-w-0">
              <button className="_im_back" onClick={onClose}>
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="19" y1="12" x2="5" y2="12"/>
                  <polyline points="12 19 5 12 12 5"/>
                </svg>
                Back to Case Details
              </button>

              <h1 className="_im_title font-serif">
                {title}
              </h1>

              <div className="_im_chips">
                {/* Type pill */}
                <span
                  className="_im_type_pill"
                  data-type={isProduct ? 'product' : 'patent'}
                >
                  {isProduct ? 'Product' : 'Patent'}
                </span>

                <span className="_im_chip">
                  <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/></svg>
                  Case: {caseLabel}
                </span>

                <span className="_im_chip">
                  <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/></svg>
                  {isProduct ? `Product: ${entryId}` : `Patent: ${entryId}`}
                </span>

                <span className="inline-flex items-center gap-1.25 text-xs font-semibold py-0.75 px-2.25 rounded-lg whitespace-nowrap" style={{ background:riskBg, color:riskColor }}>
                  <span className="size-1.25 rounded-full bg-current shrink-0" />
                  {riskLevel} similarity · {scoreNum}%
                </span>
              </div>
            </div>

            <button className="_im_x" onClick={onClose} aria-label="Close">
              <X size={15} />
            </button>
          </div>
        </div>

        {/* ── BODY ── */}
        <div className="_im_body">

          {/* Same-patent warning (standard patent type only, not nested) */}
          {sameAsPatent && !isProduct && !isNested && (
            <div className="flex items-start gap-2.5 bg-gold-tint border border-gold/22 rounded-xl py-2.75 px-3.75 mb-4.5">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--color-warn)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 mt-px">
                <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
              </svg>
              <p className="text-sm text-warn font-medium m-0 leading-[1.55]">
                Note: This infringement might be the same patent, but filed on a different database.
              </p>
            </div>
          )}

          {/* Error */}
          {error && !loading && (
            <div className="bg-danger-tint border border-danger/20 rounded-xl py-2.75 px-3.75 mb-4.5 text-sm text-danger">
              {error}
            </div>
          )}

          {/* Spinner */}
          {loading && (
            <div className="text-center py-11 px-0">
              <div className="_im_spin" />
              <p className="text-sm text-soft">Loading infringement details…</p>
            </div>
          )}

          {!loading && (
            <>
              {/* ── Info section header ── */}
              <div className="_im_sechd">
                <div className="_im_secico">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--color-navy)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                  </svg>
                </div>
                <div>
                  <div className="text-xs text-soft mb-px">
                    {isProduct ? 'Product Record' : 'Patent Record'}
                  </div>
                  <div className="text-sm font-semibold text-ink">
                    {isProduct ? 'Product Infringement Information' : 'Patent Infringement Information'}
                  </div>
                </div>
              </div>

              {/* Source + ID cards */}
              <div className="_im_info_grid">
                <div className="_im_icard">
                  <div className="_im_ilabel">Source</div>
                  <div className="_im_ival">{source}</div>
                </div>
                <div className="_im_icard">
                  <div className="_im_ilabel">{isProduct ? 'Product ID' : 'Entry ID'}</div>
                  <div className="_im_ival break-all">{entryId}</div>
                </div>
              </div>

              {/* The match's own claims, in a block that opens and closes.
              Long lists show the first PATENT_CLAIMS_PREVIEW_COUNT claims until the user asks for the rest. */}
              {isProduct && productClaims.length > 0 && (
                <ClaimsBlock
                  title="Product Claims"
                  claims={productClaims}
                  previewCount={PATENT_CLAIMS_PREVIEW_COUNT}
                  showAll={patentClaimsExpanded}
                  onToggleAll={() => setPatentClaimsExpanded(prev => !prev)}
                />
              )}

              {!isProduct && matchedPatentClaimsList.length > 0 && (
                <ClaimsBlock
                  title="Patent Claims"
                  claims={matchedPatentClaimsList}
                  numbered
                  previewCount={PATENT_CLAIMS_PREVIEW_COUNT}
                  showAll={patentClaimsExpanded}
                  onToggleAll={() => setPatentClaimsExpanded(prev => !prev)}
                />
              )}

              {/* Overlap score bar — only shown when score > 50 */}
              {scoreNum > 50 && (
              <div className="bg-white rounded-2xl border border-line py-3.5 px-4.5 mb-3.5">
                <div className="flex justify-between items-center mb-1.75 gap-2">
                  <span className="text-xs text-soft">Overlap Score</span>
                  <span className="_im_overlap_score text-xl font-semibold" style={{ color:riskColor }}>{scoreNum}%</span>
                </div>
                <div className="h-1.25 bg-ink/8 rounded-sm overflow-hidden">
                  <div className="h-full rounded-sm transition-[width] duration-500" style={{ width:`${scoreNum}%`, background:riskColor }} />
                </div>
              </div>
            )}
              {/* Visit source button */}
              <div className="mb-6.5">
                <button
                  className="_im_visit"
                  onClick={() => entryUrl && window.open(entryUrl, '_blank')}
                  disabled={!entryUrl}
                >
                  <ExternalLink size={14} />
                  {isProduct ? 'Visit Product Listing' : 'Visit Infringement Source'}
                </button>
              </div>

              {/* ── Claim Chart section header ── */}
              <div className="_im_sechd">
                <div className="_im_secico">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--color-navy)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                    <polyline points="14 2 14 8 20 8"/>
                  </svg>
                </div>
                <div>
                  <div className="text-xs text-soft mb-px">Side-by-Side</div>
                  <div className="text-sm font-semibold text-ink">Infringement Claim Chart</div>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-line overflow-hidden">
                <div className="overflow-x-auto">
                  <table className={`_im_tbl ${isProduct ? 'min-w-140' : 'min-w-120'}`}>
                    <thead>
                      <tr>
                        <th className="w-17">Claim #</th>
                        {/* Column header adapts to format */}
                        <th className="w-[30%]">
                          {isNested ? 'Reference Claim' : isProduct ? 'Reference Claim' : 'Your Patent Claim'}
                        </th>
                        <th>
                          {isNested ? 'Matched Claim' : 'Similar Infringing Claim'}
                        </th>
                        <th className="w-28">Similarity</th>
                        {/* Justification column — product only */}
                        {!isNested && <th className="w-[22%]">Justification</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {claimRows.length > 0 ? (
                        claimRows.map((row, i) => {
                          const sc  = row.similarityScore !== null ? getSimilarityScoreClass(row.similarityScore) : null;
                          const cls = sc === 'high' ? '_im_sc_h' : sc === 'medium' ? '_im_sc_m' : '_im_sc_l';
                          return (
                            <tr key={i}>
                              <td>
                                <span className="text-sm font-semibold text-navy">
                                  {row.claimNumber}
                                </span>
                              </td>
                              <td>{row.yourClaim}</td>
                             <td>
                                {row.similarClaim ? (
                                  <>
                                    <p className="mb-1.75">{row.similarClaim}</p>
                                    {/*row.urlToClaim && (
                                      <a
                                        href={row.urlToClaim}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        style={{ fontSize:11, color:'var(--accent)', display:'inline-flex', alignItems:'center', gap:3, fontFamily:"'Inconsolata',monospace", textDecoration:'none' }}
                                      >
                                        View source →
                                      </a>
                                    )*/}
                                  </>
                                ) : (
                                  <span className="text-soft text-xs">No similar claim found</span>
                                )}
                              </td>
                              <td>
                                {row.similarityScore !== null ? (
                                  <span className={`_im_sc ${cls}`}>
                                    {formatSimilarityScore(row.similarityScore)}
                                  </span>
                                ) : (
                                  <span className="text-soft text-xs">—</span>
                                )}
                              </td>
                              {/* Justification cell —  not nested */}
                              {!isNested && (
                              <td>
                                {row.justification ? (
                                  <div className="_im_justification">{row.justification}</div>
                                ) : (
                                  <span className="text-soft text-xs">—</span>
                                )}
                              </td>
                            )}
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={!isNested ? 5 : 4} className="text-center py-9 px-3.5 text-soft text-xs">
                            No claim data available
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>

               {/* ── FOOTER ── */}
        <div className="_im_ft">
          <button className="_im_btnclose" onClick={onClose}>Close</button>

          <div className="_im_ft_right">
            {exportError && <span className="_im_exp_err">{exportError}</span>}
            <button
              className="_im_btnexp"
              onClick={handleExport}
              disabled={exporting || loading || !caseId || !infringementId}
            >
              {exporting ? (
                <>
                  <span className="_im_btn_spin" />
                  Exporting…
                </>
              ) : (
                <>
                  <Download size={14} />
                  Export Report
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </>
  );

  return createPortal(content, document.body);
};

export default InfringementModal;
