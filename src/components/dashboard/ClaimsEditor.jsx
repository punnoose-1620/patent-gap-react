import { useState, useEffect } from 'react';
import { patentApi } from '../../api/patentApi';

// ── Shared style for the up/down/remove control buttons ──
const controlBtnStyle = (disabled) => `flex size-9 items-center justify-center rounded-full bg-press transition-colors ${disabled ? 'cursor-not-allowed text-edge' : 'cursor-pointer text-ink'}`;

// ── Detect whether claims is v2 (object with numeric keys) ──
const isV2Claims = (claims) => {
  if (!claims || Array.isArray(claims)) return false;
  if (typeof claims !== 'object') return false;
  const keys = Object.keys(claims);
  return keys.length > 0 && keys.every(k => !isNaN(Number(k)));
};

// ── Extract sorted entries from v2 object ──
const getV2Entries = (claims) =>
  Object.entries(claims)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([idx, val]) => ({ idx: Number(idx), ...val }));

// ── Derive unique claim types for tab bar ──
const getClaimTypes = (entries) => {
  const seen = new Set();
  const types = [];
  entries.forEach(e => {
    const t = (e.claim_type || 'Other').trim();
    if (!seen.has(t)) { seen.add(t); types.push(t); }
  });
  return types;
};

// ────────────────────────────────────────────────────────────
// V2 — Paired-row read-only grid
// Renders BOTH columns' cells for the same claim as siblings in
// one CSS grid row, so the row height auto-stretches to whichever
// side is taller — the two sides can never drift out of sync.
// ────────────────────────────────────────────────────────────
const V2PairedGrid = ({ entries, onEdit }) => (
  <div>
    {/* ── Header row: labels, same 2-col grid as the rows below ── */}
    <div className="mb-1 grid grid-cols-2 gap-5 max-sm:hidden">
      {['Original claims', 'Market language claims'].map((label, i) => (
        <div key={label} className={`flex items-center ${i === 1 ? 'justify-between' : 'justify-start'}`}>
          <span className={`text-xs font-medium text-soft ${i === 1 ? 'pl-6' : ''}`}>
            {label}
          </span>
          {i === 1 && onEdit && (
            <button
              onClick={onEdit}
              title="Edit claims"
              className="icon-btn"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
              </svg>
            </button>
          )}
        </div>
      ))}
    </div>

    {/* ── Paired rows ──
        Grid auto-flow places children left-to-right, wrapping into a
        new row every 2 items. Each row's height auto-sizes to its
        tallest cell, so left/right always line up per-claim without
        any JS height measurement. ── */}
    <div className="grid grid-cols-2 gap-x-5 gap-y-3 max-sm:grid-cols-1">
      {entries.flatMap((entry, i) => {
        const isLast = i === entries.length - 1;
        const cellStyle = `leading-[1.8] wrap-anywhere ${isLast ? '' : 'sm:border-b sm:border-b-line'}`;
        return [
          <p key={`${entry.idx}-doc`} className={`${cellStyle} py-5 pr-5 max-sm:pb-1`}>
            <span className="claim-no">
              {entry.idx + 1}.
            </span>
            {entry.documented_claim || <em className="text-soft">—</em>}
          </p>,
          <p key={`${entry.idx}-market`} className="self-start rounded-[18px] bg-tint px-6 py-5 leading-[1.8] wrap-anywhere max-sm:mb-4 max-sm:px-5">
            <span className="claim-no">
              {entry.idx + 1}.
            </span>
            {entry.market_language_claim || <em className="text-soft">—</em>}
          </p>,
        ];
      })}
    </div>
  </div>
);

// ────────────────────────────────────────────────────────────
// V2 — Paired-row edit grid
// Same row-per-claim structure as V2PairedGrid, but each cell is a
// textarea instead of a <p>. Grid auto-sizing keeps both textareas'
// rows visually aligned, and a single Save commits both fields
// together.
// ────────────────────────────────────────────────────────────
const V2EditPanel = ({ entries, onCancel, onSave, saving }) => {
  const [localEntries, setLocalEntries] = useState(entries.map(e => ({ ...e })));

  const update = (idx, field, value) =>
    setLocalEntries(prev => prev.map(e => e.idx === idx ? { ...e, [field]: value } : e));

  return (
    <div className="mt-4">
      <div className="text-xs text-soft mb-3">
        Editing claims
      </div>

      {/* ── Header labels, same 2-col grid as the rows below ── */}
      <div className="mb-2.5 grid grid-cols-2 gap-3 max-sm:hidden">
        {['Original claims', 'Market language claims'].map(label => (
          <span key={label} className="text-xs font-semibold text-soft">
            {label}
          </span>
        ))}
      </div>

      {/* ── Paired rows: doc textarea + market textarea per claim ──
          Emitted as flat siblings (not two nested loops) so grid
          auto-flow keeps them on the same row and the same height. */}
      <div className="mb-4 grid grid-cols-2 gap-3 max-sm:grid-cols-1">
        {localEntries.flatMap((entry) => {
          const rowStyle = 'box-border flex h-full items-start gap-3 rounded-2xl bg-tint p-3.5';
          const badge = (
            <span className="claim-no mt-2 shrink-0">
              {entry.idx + 1}
            </span>
          );
          const taStyle = 'app-input min-h-full flex-1 resize-y py-2.5 leading-[1.7]';
          return [
            <div key={`${entry.idx}-doc`} className={rowStyle}>
              {badge}
              <textarea
                value={entry.documented_claim || ''}
                onChange={e => update(entry.idx, 'documented_claim', e.target.value)}
                rows={3}
                className={taStyle}
              />
            </div>,
            <div key={`${entry.idx}-market`} className={rowStyle}>
              {badge}
              <textarea
                value={entry.market_language_claim || ''}
                onChange={e => update(entry.idx, 'market_language_claim', e.target.value)}
                rows={3}
                className={taStyle}
              />
            </div>,
          ];
        })}
      </div>

      <div className="flex gap-2 items-center">
        <button
          onClick={() => onSave(localEntries)}
          disabled={saving}
          className={`btn-new ${saving ? 'opacity-70' : 'opacity-100'}`}
        >
          {saving ? (
            <>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"
                className="animate-spin">
                <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
              </svg>
              Saving…
            </>
          ) : (
            <>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
              Save
            </>
          )}
        </button>
        <button onClick={onCancel} disabled={saving} className={`btn-export ${saving ? 'opacity-50' : 'opacity-100'}`}>
          Cancel
        </button>
      </div>
    </div>
  );
};

// ────────────────────────────────────────────────────────────
// V2 renderer — tabs + paired grid
// ────────────────────────────────────────────────────────────
const ClaimsEditorV2 = ({ caseId, initialClaims, onSave }) => {
  const [claimsObj, setClaimsObj]       = useState(initialClaims);
  const [activeType, setActiveType]     = useState(null);
  const [isEditing, setIsEditing]       = useState(false);
  const [saving, setSaving]             = useState(false);
  const [saveError, setSaveError]       = useState(null);

  useEffect(() => { setClaimsObj(initialClaims); }, [initialClaims]);

  const allEntries  = getV2Entries(claimsObj);
  const claimTypes  = getClaimTypes(allEntries);

  // Default to first tab
  const currentType = activeType || claimTypes[0] || null;

  const filteredEntries = currentType
    ? allEntries.filter(e => (e.claim_type || 'Other').trim() === currentType)
    : allEntries;

  const handleSave = async (updatedEntries) => {
    try {
      setSaving(true);
      setSaveError(null);
      // Merge edits back into claimsObj
      const next = { ...claimsObj };
      updatedEntries.forEach(entry => {
        next[entry.idx] = {
          ...next[entry.idx],
          documented_claim: entry.documented_claim,
          market_language_claim: entry.market_language_claim,
        };
      });
      await patentApi.updateCase(caseId, { claims: next });
      setClaimsObj(next);
      onSave(next);
      setIsEditing(false);
    } catch (err) {
      setSaveError(err?.message || 'Failed to save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
  <div>
    {/* ── Tab bar ── */}
    <div className="relative mb-4">
      <div className="pill-tabs -mx-2">
        {claimTypes.map(type => (
        <button
          key={type}
          onClick={() => { setActiveType(type); setIsEditing(false); }}
          className={`pill-tab${currentType === type ? ' active' : ''}`}
        >
            {type}
            <span className="pill-count">
              {allEntries.filter(e => (e.claim_type || 'Other').trim() === type).length}
            </span>
          </button>
       ))}
      </div>
    </div>

      {saveError && (
        <p className="text-xs text-danger mb-3.5">
          ✗ {saveError}
        </p>
      )}

      {/* ── Edit panel (replaces the paired grid when active) ── */}
      {isEditing ? (
        <V2EditPanel
          entries={filteredEntries}
          saving={saving}
          onCancel={() => setIsEditing(false)}
          onSave={handleSave}
        />
      ) : (
        /* ── Paired read view ── */
        <V2PairedGrid
          entries={filteredEntries}
          onEdit={() => setIsEditing(true)}
        />
      )}
    </div>
  );
};

// ────────────────────────────────────────────────────────────
// V1 renderer — original list editor (unchanged)
// ────────────────────────────────────────────────────────────
const ClaimsEditorV1 = ({ caseId, initialClaims, onSave }) => {
  const [editing,   setEditing]   = useState(false);
  const [claims,    setClaims]    = useState(initialClaims || []);
  const [saving,    setSaving]    = useState(false);
  const [saveError, setSaveError] = useState(null);

  useEffect(() => { setClaims(initialClaims || []); }, [initialClaims]);

  const startEdit = () => { setEditing(true); setSaveError(null); };

  const cancel = () => {
    setClaims(initialClaims || []);
    setEditing(false);
    setSaveError(null);
  };

  const updateClaim = (index, value) =>
    setClaims(prev => prev.map((c, i) => i === index ? value : c));

  const addClaim = () => {
    setClaims(prev => [...prev, '']);
    setTimeout(() => {
      const textareas = document.querySelectorAll('.claim-textarea');
      textareas[textareas.length - 1]?.focus();
    }, 0);
  };

  const removeClaim = (index) =>
    setClaims(prev => prev.filter((_, i) => i !== index));

  const moveClaim = (index, direction) => {
    const next = [...claims];
    const swap = index + direction;
    if (swap < 0 || swap >= next.length) return;
    [next[index], next[swap]] = [next[swap], next[index]];
    setClaims(next);
  };

  const save = async () => {
    const trimmed = claims.map(c => c.trim()).filter(Boolean);
    if (!trimmed.length) { setSaveError('At least one claim is required.'); return; }
    const orig = (initialClaims || []).map(c => c.trim()).filter(Boolean);
    if (JSON.stringify(trimmed) === JSON.stringify(orig)) { setEditing(false); return; }
    try {
      setSaving(true);
      setSaveError(null);
      await patentApi.updateCase(caseId, { claims: trimmed });
      onSave(trimmed);
      setEditing(false);
    } catch (err) {
      setSaveError(err?.message || 'Failed to save claims. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  // ── Read-only view ──
  if (!editing) {
    return (
      <div className="relative">
        <button
          onClick={startEdit}
          title="Edit claims"
          className="icon-btn absolute -top-1.5 right-0"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
          </svg>
        </button>

        <div className="flex flex-col pr-10">
          {claims.map((claim, index) => {
            const parts        = claim.split('. ');
            const claimIndex   = parseInt(parts[0]);
            const claimContent = parts.slice(1).join('. ');
            const display      = !isNaN(claimIndex) && claimContent
              ? (claimIndex === 1 ? claimContent : `${claimIndex - 1}. ${claimContent}`)
              : claim;
            return (
              <p key={index} className={`py-4 leading-[1.8] wrap-anywhere ${index < claims.length - 1 ? 'border-b border-b-line' : 'border-b-0'}`}>
                <span className="claim-no">
                  {index + 1}.
                </span>
                {display}
              </p>
            );
          })}
          {claims.length === 0 && (
            <p className="text-sm text-soft m-0 italic">
              No claims yet. Click edit to add claims.
            </p>
          )}
        </div>
      </div>
    );
  }

  // ── Edit view ──
  return (
    <div>
      <div className="flex flex-col gap-2.5 mb-3">
        {claims.map((claim, index) => (
          <div key={index} className="flex items-start gap-3 rounded-2xl bg-tint p-3.5">
            <span className="claim-no mt-2 shrink-0">
              {index + 1}
            </span>
            <textarea
              className="claim-textarea app-input flex-1 resize-y py-2.5 leading-[1.7]"
              value={claim}
              onChange={e => updateClaim(index, e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Escape') { cancel(); return; }
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { save(); return; }
              }}
              rows={3}
            />
            <div className="flex flex-col gap-1 shrink-0">
              <button onClick={() => moveClaim(index, -1)} disabled={index === 0}
                title="Move up" className={controlBtnStyle(index === 0)}>
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="18 15 12 9 6 15"/>
                </svg>
              </button>
              <button onClick={() => moveClaim(index, 1)} disabled={index === claims.length - 1}
                title="Move down" className={controlBtnStyle(index === claims.length - 1)}>
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="6 9 12 15 18 9"/>
                </svg>
              </button>
              <button onClick={() => removeClaim(index)} title="Remove claim"
                className={`text-danger! mt-0.5! hover:bg-danger-tint ${controlBtnStyle(false)}`}>
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"/>
                  <line x1="6"  y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>
          </div>
        ))}
      </div>

      <button onClick={addClaim} className="mb-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-edge font-semibold text-soft transition-colors hover:border-navy hover:text-navy"
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <line x1="12" y1="5" x2="12" y2="19"/>
          <line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
        Add Claim
      </button>

      {saveError && (
        <p className="text-xs text-danger mb-2.5">
          ✗ {saveError}
        </p>
      )}

      <div className="flex gap-2 items-center">
        <button onClick={save} disabled={saving} className={`btn-new ${saving ? 'opacity-70' : 'opacity-100'}`}>
          {saving ? (
            <>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"
                className="animate-spin">
                <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
              </svg>
              Saving…
            </>
          ) : (
            <>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
              Save Claims
            </>
          )}
        </button>
        <button onClick={cancel} disabled={saving} className={`btn-export ${saving ? 'opacity-50' : 'opacity-100'}`}>
          Cancel
        </button>
        <span className="text-xs text-soft ml-auto">
          ⌘↵ save · esc cancel
        </span>
      </div>
    </div>
  );
};

// ────────────────────────────────────────────────────────────
// Public export — auto-dispatches to v1 or v2
// ────────────────────────────────────────────────────────────
const ClaimsEditor = ({ caseId, initialClaims, onSave }) => {
  if (isV2Claims(initialClaims)) {
    return (
      <ClaimsEditorV2
        caseId={caseId}
        initialClaims={initialClaims}
        onSave={onSave}
      />
    );
  }
  return (
    <ClaimsEditorV1
      caseId={caseId}
      initialClaims={initialClaims}
      onSave={onSave}
    />
  );
};

export default ClaimsEditor;
