import { useState, useEffect, useRef } from 'react';
import { Info } from 'lucide-react';
import { patentApi } from '../../api/patentApi';


// ── Small inline tooltip, shown right next to the row label. ──
const LabelTooltip = ({ text }) => {
  const [visible, setVisible] = useState(false);
  const wrapRef = useRef(null);

  const supportsHover = typeof window !== 'undefined'
    && window.matchMedia
    && window.matchMedia('(hover: hover)').matches;

  if (!text) return null;

  useEffect(() => {
    if (!visible) return;
    const handleOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setVisible(false);
      }
    };
    document.addEventListener('touchstart', handleOutside);
    document.addEventListener('mousedown', handleOutside);
    return () => {
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('mousedown', handleOutside);
    };
  }, [visible]);

  const hoverHandlers = supportsHover
    ? {
        onMouseEnter: () => setVisible(true),
        onMouseLeave: () => setVisible(false),
      }
    : {
        onClick: (e) => {
          e.stopPropagation();
          setVisible(v => !v);
        },
      };

  return (
    <span
      ref={wrapRef}
      className="relative inline-flex items-center"
      {...hoverHandlers}
    >
      <Info size={13} color="var(--color-navy)" className="cursor-help shrink-0 opacity-85" />
      {visible && (
        <span
          className="absolute bottom-[130%] left-1/2 -translate-x-1/2 bg-navy text-white text-xs leading-[1.4] py-1.75 px-2.5 rounded-lg whitespace-normal w-55 max-w-[60vw] text-left z-20 shadow-pop"
        >
          {text}
          <span
            className="absolute top-full left-1/2 -translate-x-1/2 size-0 border-l-5 border-l-transparent border-r-5 border-r-transparent border-t-5 border-t-navy"
          />
        </span>
      )}
    </span>
  );
};
// ── Normalize whatever shape `keywords` comes in as (array or
// comma-string) into a clean array of trimmed, non-empty strings. ──
const toArray = (val) => {
  if (Array.isArray(val)) return val.filter(Boolean);
  if (typeof val === 'string') {
    return val.split(',').map(s => s.trim()).filter(Boolean);
  }
  return [];
};

/**
 * Editable "Keywords" info row — same read/edit toggle pattern as
 * EditableInventorsRow / EditableTitleRow, but for a comma-separated
 * list of keywords instead of a single string.
 *
 * Props:
 *  - caseId: patent case id, forwarded to patentApi.updateCase
 *  - initialValue: raw keywords value from caseData (array or string)
 *  - onSave(newKeywordsArray): called after a successful save so the
 *    parent can update its local caseData state
 *  - icon: optional lucide icon component to render next to the label
 *  - label: row label text (defaults to "Keywords")
 */
const EditableKeywordsRow = ({ caseId, initialValue, onSave, icon: Icon, label = 'Keywords', tooltip }) => {
  const [editing, setEditing]     = useState(false);
  const [keywords, setKeywords]   = useState(toArray(initialValue));
  const [inputValue, setInputValue] = useState('');
  const [saving, setSaving]       = useState(false);
  const [saveError, setSaveError] = useState(null);

  useEffect(() => { setKeywords(toArray(initialValue)); }, [initialValue]);

  const startEdit = () => {
    setInputValue(keywords.join(', '));
    setEditing(true);
    setSaveError(null);
  };

  const cancel = () => {
    setKeywords(toArray(initialValue));
    setEditing(false);
    setSaveError(null);
  };

  const save = async () => {
    const trimmed = inputValue.split(',').map(k => k.trim()).filter(Boolean);
    const deduped = [...new Set(trimmed)];

    const orig = toArray(initialValue);
    if (JSON.stringify(deduped) === JSON.stringify(orig)) {
      setEditing(false);
      return;
    }

    try {
      setSaving(true);
      setSaveError(null);
      await patentApi.updateCase(caseId, { keywords: deduped });
      setKeywords(deduped);
      onSave(deduped);
      setEditing(false);
    } catch (err) {
      setSaveError(err?.message || 'Failed to save keywords. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const displayValue = keywords.length
    ? keywords.map(k => k.charAt(0).toUpperCase() + k.slice(1)).join(', ')
    : 'No keywords available';

  // ── Read-only view ──
  if (!editing) {
    return (
      <div className="pd-info-row pd-info-row--edit">
                <div className="pd-info-label-wrap">
          {Icon && <Icon size={13} color="var(--color-soft)" className="shrink-0" />}
          <span className="pd-info-label">{label}</span>
          <LabelTooltip text={tooltip} />
        </div>
        <span className="pd-info-value flex-1">{displayValue}</span>
        <button
          onClick={startEdit}
          title={`Edit ${label}`}
          className="icon-btn"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
          </svg>
        </button>
      </div>
    );
  }

  // ── Edit view ──
  const livePreview = inputValue.split(',').map(s => s.trim()).filter(Boolean);

  return (
    <div className="grid gap-2 py-2.5">
       <div className="pd-info-label-wrap">
        {Icon && <Icon size={13} color="var(--color-soft)" className="shrink-0" />}
        <span className="pd-info-label">{label}</span>
        <LabelTooltip text={tooltip} />
      </div>

      <input
        type="text"
        value={inputValue}
        onChange={e => setInputValue(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Escape') { cancel(); return; }
          if (e.key === 'Enter') { e.preventDefault(); save(); return; }
        }}
        placeholder="Comma-separated keywords (e.g. funnel, blower, partition)"
        className="app-input"
        autoFocus
      />

      {livePreview.length > 0 && (
        <div className="flex flex-wrap gap-1.25">
          {livePreview.map((k, i) => (
            <span key={i} className="pcard-num m-0">{k}</span>
          ))}
        </div>
      )}

      {saveError && (
        <p className="text-xs text-danger m-0">
          ✗ {saveError}
        </p>
      )}

      <div className="flex gap-2 items-center">
        <button onClick={save} disabled={saving} className={`btn-new btn-sm ${saving ? 'opacity-70' : 'opacity-100'}`}>
          {saving ? (
            <>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"
                className="animate-spin">
                <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
              </svg>
              Saving…
            </>
          ) : (
            <>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
              Save
            </>
          )}
        </button>
        <button onClick={cancel} disabled={saving} className={`btn-export btn-sm ${saving ? 'opacity-50' : 'opacity-100'}`}>
          Cancel
        </button>
        <span className="text-xs text-soft ml-auto">
          ↵ save · esc cancel
        </span>
      </div>
    </div>
  );
};

export default EditableKeywordsRow;
