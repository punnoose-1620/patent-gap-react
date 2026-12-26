import { useEffect, useRef, useState } from 'react';
import {
  subscribePortfolio,
  runPortfolioAnalysis,
  clearPortfolioResult,
} from '../../utils/portfolioAnalysis';

const usePortfolioState = () => {
  const [s, setS] = useState(null);
  useEffect(() => subscribePortfolio(setS), []);
  return s;
};

const SparkIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7-4.7-1.8 4.7-1.8zM19 14l.8 2.2 2.2.8-2.2.8L19 20l-.8-2.2-2.2-.8 2.2-.8z" />
  </svg>
);

/**
 * "Portfolio analysis" button with a small confirm box.
 * Asks the backend to start the analysis for every patent in the open folder.
 */
export const PortfolioAnalysisButton = ({ folderId, folderName, count = 0, onStarted }) => {
  const s = usePortfolioState();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const boxRef = useRef(null);

  useEffect(() => {
    if (!confirmOpen) return undefined;
    const onDoc = (e) => { if (boxRef.current && !boxRef.current.contains(e.target)) setConfirmOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setConfirmOpen(false); };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); };
  }, [confirmOpen]);

  const starting = !!s?.starting;
  const here = starting && s.folderId === folderId;

  const start = async () => {
    setConfirmOpen(false);
    await runPortfolioAnalysis({ folderId, folderName });
    onStarted?.();
  };

  return (
    <div className="pf-run" ref={boxRef}>
      <button
        type="button"
        className="btn-new pf-btn"
        onClick={() => setConfirmOpen((v) => !v)}
        disabled={starting || count === 0}
        aria-expanded={confirmOpen}
        title={count === 0 ? 'No patents in this folder' : undefined}
      >
        {starting ? <span className="pf-spin" aria-hidden="true" /> : <SparkIcon />}
        <span>{here ? 'Starting analysis…' : 'Portfolio analysis'}</span>
      </button>

      {confirmOpen && !starting && (
        <div className="pf-confirm" role="dialog" aria-label="Start portfolio analysis">
          <div className="pf-confirm-title">Analyse all patents in {folderName}?</div>
          <p className="pf-confirm-text">
            {count > 0 ? `${count} patent${count !== 1 ? 's' : ''} in this folder. ` : ''}
            Each patent is analysed the same way as "Run analysis" on the patent page.
            It runs in the background, so you can keep working. Patents without keywords or claims are skipped.
          </p>
          <div className="pf-confirm-acts">
            <button type="button" className="btn-new" onClick={start}>Start analysis</button>
            <button type="button" className="btn-export" onClick={() => setConfirmOpen(false)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
};

/** Box under the section header: a loader while it starts, then what started, was skipped or failed. */
export const PortfolioAnalysisProgress = () => {
  const s = usePortfolioState();
  const [open, setOpen] = useState(false);

  if (!s || (!s.starting && !s.finished)) return null;

  if (s.starting) {
    return (
      <div className="pf-box" role="status" aria-live="polite">
        <div className="pf-box-top">
          <span className="pf-spin pf-spin--lg" aria-hidden="true" />
          <div className="min-w-0">
            <div className="pf-box-title">Starting portfolio analysis · {s.folderName}</div>
            <div className="pf-box-sub">Sending every patent in this folder to the analysis…</div>
          </div>
        </div>
        <div className="pf-track overflow-hidden" aria-hidden="true"><div className="sim-run" /></div>
      </div>
    );
  }

  const bad = !!s.error || s.errors > 0;
  return (
    <div className={`pf-box pf-box--done${bad ? ' has-errors' : ''}`} role="status" aria-live="polite">
      <div className="pf-box-top">
        <span className="pf-done-ico" aria-hidden="true">
          {s.error
            ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M12 7v6M12 17v.01" /></svg>
            : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5 9-10" /></svg>}
        </span>
        <div className="min-w-0">
          <div className="pf-box-title">
            {s.error ? 'Portfolio analysis could not start' : 'Portfolio analysis started'} · {s.folderName}
          </div>
          <div className="pf-box-sub">
            {s.error
              ? s.error
              : `${s.started} started · ${s.skipped} skipped · ${s.errors} error${s.errors !== 1 ? 's' : ''}. Each patent shows "Analysis running" until it is done.`}
          </div>
          {s.message && !s.error && <div className="pf-box-note">{s.message}</div>}
          {s.details.length > 0 && (
            <>
              <button type="button" className="link-gold pf-more" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
                {open ? 'Hide details' : `Show skipped and errors (${s.details.length})`}
              </button>
              {open && (
                <ul className="pf-list">
                  {s.details.map((d, i) => (
                    <li key={i}>
                      <span className={`pf-tag ${d.kind}`}>{d.kind === 'error' ? 'Error' : 'Skipped'}</span>
                      <b>{d.id || '—'}</b>
                      {d.reason && <span className="text-soft"> · {d.reason}</span>}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
        <button type="button" className="alert-close" onClick={clearPortfolioResult} aria-label="Close">×</button>
      </div>
    </div>
  );
};
