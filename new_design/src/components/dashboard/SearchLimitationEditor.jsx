// ===========================
// FILE: SearchLimitationEditor.jsx
// Self-contained — imports only what it needs.
// Props:
//   caseId        {string}   — used for the API call
//   initialData   {object}   — { companies: [], keywords: [], urls: [] }
//   onSave        {function} — called with the saved payload on success
// ===========================

import { useState, useEffect, useRef } from 'react';
import { patentApi } from '../../api/patentApi';

// ─── URL validation ───────────────────────────────────────────
const URL_REGEX = /^(https?:\/\/)?(www\.)?[\w-]+(\.[\w-]+)+(\/[\w\-./?%&=]*)?$/i;

// ─── Shared Tailwind classes ─────────────────────────────────────
const LABEL_STYLE = 'mb-1.5 block text-sm text-soft';

const wrapStyle = (hasError = false) =>
  `box-border flex min-h-11 cursor-text flex-wrap items-center gap-1.5 rounded-xl border bg-white px-2.5 py-1.5 transition-colors focus-within:border-gold ${hasError ? 'border-danger' : 'border-edge'}`;

const rawInputStyle = 'min-w-35 flex-1 border-0 bg-transparent px-1 text-sm text-ink outline-none placeholder:text-soft';

const tagStyle = 'inline-flex min-h-7 items-center gap-1 rounded-full bg-press py-0.5 pr-1.5 pl-3 text-xs text-ink wrap-anywhere';

const tagXStyle = 'flex size-6 items-center justify-center rounded-full text-sm leading-none text-soft hover:bg-white hover:text-ink';
// ─── Generic alphanumeric tag input ──────────────────────────
const ALPHANUMERIC_REGEX = /^[a-zA-Z0-9\s\-_.&]+$/;


// ─── Generic alphanumeric tag input ──────────────────────────
const TagInput = ({ tags, onAdd, onRemove, placeholder }) => {
  const [raw, setRaw] = useState('');
  const [tagError, setTagError] = useState('');
  const inputRef = useRef();

  const commit = () => {
    // ── Split on commas so "gear,cable" — whether typed fast, pasted,
    //    or delivered by autofill as one chunk in a single onChange —
    //    becomes two separate tags instead of one invalid string. ──
    const parts = raw.split(',').map(s => s.trim()).filter(Boolean);
    if (!parts.length) return;

    const badParts = [];
    parts.forEach(v => {
      // ── Alphanumeric validation ──────────────────────────────
      if (ALPHANUMERIC_REGEX.test(v)) {
        onAdd(v);
      } else {
        badParts.push(v);
      }
    });

    if (badParts.length) {
      setTagError(`"${badParts.join('", "')}" — only letters, numbers, spaces, and - _ . & are allowed`);
      setTimeout(() => setTagError(''), 3200);
    } else {
      setTagError('');
    }

    setRaw('');
  };


  return (
    <div className={wrapStyle(!!tagError)} onClick={() => inputRef.current?.focus()}>
      {tags.map((v, i) => (
        <span key={i} className={tagStyle}>
          {v}
          <button
            className={tagXStyle}
            onClick={e => { e.stopPropagation(); onRemove(i); }}
          >×</button>
        </span>
      ))}
      <input
        ref={inputRef}
        value={raw}
        onChange={e => { setRaw(e.target.value); if (tagError) setTagError(''); }}
        onKeyDown={e => {
          if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); commit(); }
          if (e.key === 'Backspace' && !raw && tags.length) onRemove(tags.length - 1);
        }}
        onPaste={e => {
          // ── Handle pasted comma-separated text immediately ──
          const pasted = e.clipboardData?.getData('text');
          if (pasted && pasted.includes(',')) {
            e.preventDefault();
            setRaw(prev => prev + pasted);
            // commit on next tick so `raw` state has updated
            setTimeout(commit, 0);
          }
        }}
        onBlur={commit}
        placeholder={tags.length ? '' : placeholder}
        autoComplete="off"
        className={rawInputStyle}
      />
      {tagError && (
        <p className="w-full text-xs text-danger mt-1">
          ✗ {tagError}
        </p>
      )}
    </div>
  );
};

// ─── URL tag input with validation ───────────────────────────
const UrlTagInput = ({ tags, onAdd, onRemove }) => {
  const [raw,      setRaw]      = useState('');
  const [urlError, setUrlError] = useState('');
  const inputRef = useRef();

  const commit = () => {
    const parts = raw.split(',').map(s => s.trim()).filter(Boolean);
    if (!parts.length) return;

    const badParts = [];
    parts.forEach(v => {
      if (URL_REGEX.test(v)) {
        onAdd(v);
      } else {
        badParts.push(v);
      }
    });

    if (badParts.length) {
      setUrlError(`"${badParts.join('", "')}" is not a valid URL — try www.example.org or https://example.org`);
      setTimeout(() => setUrlError(''), 3200);
    } else {
      setUrlError('');
    }

    setRaw('');
  };

  return (
    <>
      <div className={wrapStyle(!!urlError)} onClick={() => inputRef.current?.focus()}>
        {tags.map((v, i) => (
          <span key={i} className={tagStyle}>
            {v}
            <button
              className={tagXStyle}
              onClick={e => { e.stopPropagation(); onRemove(i); }}
            >×</button>
          </span>
        ))}
        <input
          ref={inputRef}
          value={raw}
          onChange={e => { setRaw(e.target.value); if (urlError) setUrlError(''); }}
          onKeyDown={e => {
            if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); commit(); }
            if (e.key === 'Backspace' && !raw && tags.length) onRemove(tags.length - 1);
          }}
          onPaste={e => {
            const pasted = e.clipboardData?.getData('text');
            if (pasted && pasted.includes(',')) {
              e.preventDefault();
              setRaw(prev => prev + pasted);
              setTimeout(commit, 0);
            }
          }}
          onBlur={commit}
          placeholder={tags.length ? '' : 'www.example.org — press Enter or comma'}
          autoComplete="off"
          className={rawInputStyle}
        />
      </div>

      {urlError
        ? <p className="text-xs text-danger mt-1.25">
            ✗ {urlError}
          </p>
        : <p className="text-xs text-soft mt-1.25">
            Accepts www.domain.tld · https://domain.tld · domain.tld
          </p>
      }
    </>
  );
};

// ─── Field wrapper ────────────────────────────────────────────
const Field = ({ label, children }) => (
  <div className="mb-4">
    <span className={LABEL_STYLE}>{label}</span>
    {children}
  </div>
);

// ─── Main export ──────────────────────────────────────────────
const SearchLimitationEditor = ({ caseId, initialData, allKeywords = [], onSave }) => {
  const [companies, setCompanies] = useState(initialData?.companies || []);
 // const [keywords,     setKeywords]     = useState(initialData?.keywords     || []);
  const [urls,      setUrls]      = useState(initialData?.urls      || []);
  const [saving,    setSaving]    = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [saved,     setSaved]     = useState(false);

  // Sync if parent re-fetches data
  useEffect(() => {
    setCompanies(initialData?.companies || []);
   // setKeywords(initialData?.keywords         || []);
    setUrls(initialData?.urls           || []);
  }, [initialData]);

  const addTo    = setter => v  => setter(prev => prev.includes(v) ? prev : [...prev, v]);
  const removeAt = setter => i  => setter(prev => prev.filter((_, idx) => idx !== i));

  const handleSave = async () => {
    if (!companies.length && !urls.length) {
      setSaveError('Add at least one value before saving.');
      return;
    }
    try {
      //alert('This will save the search limitations to the case. The infringement analysis will then exclude any patents matching these companies, keywords, or URLs.');
      setSaving(true);
      setSaveError(null);
      // ── Merge: keep existing case keywords that weren't part of the
      //    previous search-limitation set, then add the current limitation keywords ──
      //const prevLimitationKeywords = initialData?.keywords || [];
      //const keptExistingKeywords = allKeywords.filter(k => !prevLimitationKeywords.includes(k));
      //const mergedKeywords = [...new Set([...keptExistingKeywords, ...keywords])];

      console.log('💾 Saving search limitations payload', caseId, { companies, urls });
      await patentApi.updateCase(caseId, {
        searchLimitations: { companies, urls },
           
      });
      onSave?.({ companies, urls });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      //alert('Failed to save search limitations. Please try again.');
      setSaveError(err?.message || 'Failed to save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    
    setCompanies(initialData?.companies || []);
   // setKeywords(initialData?.keywords         || []);
    setUrls(initialData?.urls           || []);
    setSaveError(null);
  };

  return (
    <div>
      <Field label="Companies">
        <TagInput
          tags={companies}
          onAdd={addTo(setCompanies)}
          onRemove={removeAt(setCompanies)}
          placeholder="Type a company name and press Enter or comma…"
        />
      </Field>

     {/* ── Keywords / Terms field commented out — keywords are now edited
      directly via EditableKeywordsRow on the case info panel instead.
      `keywords` state + the merge logic in handleSave are left in place
      untouched so existing search-limitation keywords still round-trip
      correctly; there's just no UI here to add/remove them anymore. ──
      <Field label="Keywords / Terms">
        <TagInput
          tags={keywords}
          onAdd={addTo(setKeywords)}
          onRemove={removeAt(setKeywords)}
          placeholder="Type a keyword and press Enter or comma…"
        />
      </Field>
      */}

      <Field label="Reference URLs">
        <UrlTagInput
          tags={urls}
          onAdd={addTo(setUrls)}
          onRemove={removeAt(setUrls)}
        />
      </Field>

      {saveError && (
        <p className="text-xs text-danger mb-2.5">
          ✗ {saveError}
        </p>
      )}

      {/* ── Action row ── */}
      <div className="flex gap-2 items-center pt-3.5 border-t border-t-line">
        <button
          onClick={handleSave}
          disabled={saving}
          className={`btn-new ${saving ? 'opacity-70' : 'opacity-100'}`}
        >
          {saving ? (
            <>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="animate-spin">
                <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
              </svg>
              Saving…
            </>
          ) : (
            <>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
              Save
            </>
          )}
        </button>

        <button
          onClick={handleCancel}
          disabled={saving}
          className={`btn-export ${saving ? 'opacity-50' : 'opacity-100'}`}
        >
          Cancel
        </button>


        {saved && (
          <span className="text-xs text-navy flex items-center gap-1">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
            Saved
          </span>
        )}
      </div>
    </div>
  );
};

export default SearchLimitationEditor;
