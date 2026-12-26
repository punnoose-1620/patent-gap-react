import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { patentApi } from '../../api/patentApi';


// ─── Inline editable context/description ─────────────────────────────────────
// When `matchToRef` points at the sibling Case Information column, long
// descriptions are clamped so this card ends on a similar line, with
// "..... see more" to expand. Short descriptions are left alone.
const ContextEditor = ({ caseId, initialValue, onSave, matchToRef }) => {
  const [editing, setEditing]     = useState(false)
  const [value, setValue]         = useState(initialValue || '')
  const [saving, setSaving]       = useState(false)
  const [saveError, setSaveError] = useState(null)
  const [expanded, setExpanded]   = useState(false)
  const [clampPx, setClampPx]     = useState(null)
  const textareaRef               = useRef()
  const containerRef              = useRef(null)
  const textWrapRef               = useRef(null)

  useEffect(() => { setValue(initialValue || '') }, [initialValue])

  useEffect(() => {
    setExpanded(false)
    setClampPx(null)
  }, [caseId])

  useLayoutEffect(() => {
    const recompute = () => {
      if (editing) {
        setClampPx(null)
        return
      }
      // Keep clampPx while expanded so "see less" can still render; only
      // skip remeasuring until collapsed again.
      if (expanded) return
      if (typeof window !== 'undefined' && window.innerWidth <= 900) {
        setClampPx(null)
        return
      }

      // Use inner SectionCard heights — grid cells stretch to the row, so the
      // wrapper offsetHeight is always equalized and would never trigger a clamp.
      const leftWrap = matchToRef?.current
      const left = leftWrap?.firstElementChild || leftWrap
      const rightCol = containerRef.current?.closest('[data-pd-context-col]')
      const right = rightCol?.firstElementChild || rightCol
      const textWrap = textWrapRef.current
      if (!left || !right || !textWrap) {
        setClampPx(null)
        return
      }

      // Measure natural heights with clamp temporarily cleared
      const prevMax = textWrap.style.maxHeight
      textWrap.style.maxHeight = 'none'
      const leftH = left.offsetHeight
      const rightH = right.offsetHeight
      const textH = textWrap.offsetHeight
      textWrap.style.maxHeight = prevMax

      if (rightH <= leftH + 2) {
        setClampPx(prev => (prev == null ? prev : null))
        return
      }

      const minLines = Math.round(13.5 * 1.7 * 4) // ~4 lines
      const next = Math.max(textH - (rightH - leftH), minLines)
      setClampPx(prev => (prev != null && Math.abs(prev - next) < 2 ? prev : next))
    }

    recompute()

    // Only observe the Case Information card — observing the context column
    // while clamping it would feedback-loop through ResizeObserver.
    const leftWrap = matchToRef?.current
    const left = leftWrap?.firstElementChild || leftWrap
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(recompute) : null
    if (ro && left) ro.observe(left)
    window.addEventListener('resize', recompute)
    return () => {
      ro?.disconnect()
      window.removeEventListener('resize', recompute)
    }
  }, [editing, expanded, value, caseId, initialValue, matchToRef])
   
  const startEdit = () => {
    setEditing(true)
    setSaveError(null)
    setExpanded(true)
    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus()
        textareaRef.current.selectionStart = textareaRef.current.value.length
      }
    }, 0)
  }

  const cancel = () => {
    setValue(initialValue || '')
    setEditing(false)
    setSaveError(null)
  }

  const save = async () => {
    const trimmed = value.trim()
    if (!trimmed) { setSaveError('Description cannot be empty.'); return }
    if (trimmed === (initialValue || '').trim()) { setEditing(false); return }

    try {
      setSaving(true)
      setSaveError(null)
      await patentApi.updateCase(caseId, { context: trimmed })
      onSave(trimmed)
      setEditing(false)
    } catch (err) {
      setSaveError(err?.message || 'Failed to save. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Escape')                           { cancel(); return }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { save();   return }
  }

  if (!editing) {
    const clamped = clampPx != null && !expanded

    return (
      <div ref={containerRef} className="relative">
        <div
          ref={textWrapRef}
          className={`relative pr-9 ${clamped ? 'overflow-hidden' : ''}`} style={{ maxHeight: clamped ? clampPx : undefined }}
        >
          <p className="text-sm text-body leading-[1.7] m-0">
            {value || 'No description available.'}
          </p>

          {clamped && (
            <div
              className="absolute left-0 right-9 bottom-0 pt-7 bg-linear-to-b from-tint/0 to-tint to-45% pointer-events-none"
            >
              <button
                type="button"
                onClick={() => setExpanded(true)}
                className="pointer-events-auto bg-transparent border-0 p-0 m-0 cursor-pointer link-gold p-0 text-sm"
              >
                ..... see more
              </button>
            </div>
          )}
        </div>

        {expanded && clampPx != null && (
          <button
            type="button"
            onClick={() => setExpanded(false)}
            className="bg-transparent border-0 px-0 pt-1.5 pb-0 m-0 link-gold pt-2"
          >
            see less
          </button>
        )}

        <button
          onClick={startEdit}
          title="Edit description"
          className="icon-btn absolute -top-1.5 -right-1"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
          </svg>
        </button>
      </div>
    )
  }

  return (
    <div>
      <textarea
        ref={textareaRef}
        value={value}
        onChange={e => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        rows={6}
        className="app-input mb-3 min-h-40 py-3 leading-[1.7]"
      />

      {saveError && (
        <p className="text-xs text-danger mb-2 mb-2">
          ✗ {saveError}
        </p>
      )}

      <div className="flex gap-2 items-center">
        <button
          onClick={save}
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

        <button
          onClick={cancel}
          disabled={saving}
          className={`btn-export ${saving ? 'opacity-50' : 'opacity-100'}`}
        >
          Cancel
        </button>

        <span className="text-xs text-soft ml-auto">
          ⌘↵ save · esc cancel
        </span>
      </div>
    </div>
  )
}

export default ContextEditor;
