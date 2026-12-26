import { useState, useEffect, useRef } from 'react';

/**
 * NotificationBell
 * Props:
 *   patents — the full mappedPatents array from DashboardPage
 *   onPatentClick — called with the patent object when user clicks a row
 */
const NotificationBell = ({ patents = [], onPatentClick }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const updatedPatents = patents.filter(p => p.hasUpdates);
  const count = updatedPatents.length;

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={ref} className="relative">
      {/* ── Bell button ── */}
      <button
        className="tn-icon relative"
        aria-label="Notifications"
        onClick={() => setOpen(o => !o)}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
          <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
        </svg>

        {/* Green count badge */}
        {count > 0 && (
          <span className="absolute top-1 right-0.5 min-w-4.5 h-4.25 rounded-xl bg-bronze-dark text-white text-xs font-semibold flex items-center justify-center py-0 px-0.75 leading-none ring-2 ring-white pointer-events-none">
            {count > 99 ? '99+' : count}
          </span>
        )}
      </button>

      {/* ── Dropdown ── */}
      {open && (
        <div className="absolute top-[calc(100%_+_10px)] right-0 w-90 max-w-[calc(100vw-36px)] bg-white rounded-panel shadow-pop z-999 overflow-hidden">
          {/* Header */}
          <div className="py-3 px-4 border-b border-b-line flex items-center justify-between">
            <span className="text-xs font-semibold text-soft">
              Notifications
            </span>
            {count > 0 && (
              <span className="bg-gold-tint text-bronze-deep text-xs font-semibold py-0.5 px-2 rounded-sheet">
                {count} update{count !== 1 ? 's' : ''}
              </span>
            )}
          </div>

          {/* Body */}
          <div className="max-h-85 overflow-y-auto">
            {count === 0 ? (
              <div className="py-7 px-4 text-center text-soft text-sm">
                                No new updates
              </div>
            ) : (
              updatedPatents.map((p, i) => (
                <button
                  key={p.id}
                  onClick={() => { onPatentClick?.(p); setOpen(false); }}
                  className={`w-full flex items-start gap-2.5 py-2.75 px-4 bg-transparent border-0 cursor-pointer text-left transition-colors hover:bg-tint ${i < updatedPatents.length - 1 ? 'border-b border-b-line' : 'border-b-0'}`}
                >
                  {/* Pulsing green dot */}
                  <span className="mt-1 size-1.75 rounded-full bg-gold shrink-0 animate-pulse-dot" />

                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-ink whitespace-nowrap overflow-hidden text-ellipsis mb-0.5">
                      {p.title}
                    </div>
                    <div className="flex items-center gap-1.5 whitespace-nowrap">
                      <span className="text-xs text-soft">
                        {p.patentNumber}
                      </span>
                      <span className="text-line text-xs">·</span>
                      <span className="text-xs text-soft">
                        Updated {p.updatedAt}
                      </span>
                    </div>
                  </div>

                  {/* Risk pill if applicable */}
                  {(p.riskLevel === 'high' || p.riskLevel === 'medium') && (
                    <span className={`text-xs font-semibold py-0.5 px-1.75 rounded-full shrink-0 ${p.riskLevel === 'high' ? 'bg-danger-tint' : 'bg-soft/12'} ${p.riskLevel === 'high' ? 'text-danger' : 'text-soft'}`}>
                      {p.riskLevel === 'high' ? 'High Similarity' : 'Med Similarity'}
                    </span>
                  )}
                </button>
              ))
            )}
          </div>

          {/* Footer */}
          {count > 0 && (
            <div className="py-2.5 px-4 border-t border-t-line text-center">
              <span className="text-xs text-soft">
                Click a patent to view details
              </span>
            </div>
          )}
        </div>
      )}

    </div>
  );
};

export default NotificationBell;
