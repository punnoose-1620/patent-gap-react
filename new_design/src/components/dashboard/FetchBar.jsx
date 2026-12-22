// src/components/dashboard/FetchBar.jsx

import { useState } from 'react';

export default function FetchBar({ fetchingIds, errorIds = [], initialCount }) {
  const [showFetchPopup, setShowFetchPopup] = useState(false);
  const [showErrorPopup, setShowErrorPopup] = useState(false);

  const hasFetching = fetchingIds && fetchingIds.length > 0;
  const hasErrors   = errorIds && errorIds.length > 0;

  if (!hasFetching && !hasErrors) return null;

  const pct = initialCount > 0
    ? Math.round(((initialCount - fetchingIds.length) / initialCount) * 100)
    : 0;

  return (
    <>
      <div className="fetch-box relative mb-5 rounded-2xl bg-white px-5 py-4">

        {/* ── Top row ── */}
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
          <span className="text-sm flex items-center gap-2">
            <span className="size-1.75 rounded-full bg-navy inline-block animate-pulse-dot" />
            Fetching patents
          </span>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {/* Fetching count + link */}
            {hasFetching && (
              <span className="text-sm flex items-center gap-1.5 whitespace-nowrap">
                <span className="font-semibold text-navy">
                  {fetchingIds.length} remaining
                </span>
                <button
                  onClick={() => { setShowFetchPopup(v => !v); setShowErrorPopup(false); }}
                  className="link-gold"
                >
                  View ids
                </button>
              </span>
            )}

            {/* Error count + link */}
            {hasErrors && (
              <span className="text-sm flex items-center gap-1.5 whitespace-nowrap">
                <span className="font-semibold text-danger">
                  {errorIds.length} error{errorIds.length !== 1 ? 's' : ''}
                </span>
                <button
                  onClick={() => { setShowErrorPopup(v => !v); setShowFetchPopup(false); }}
                  className="link-gold"
                >
                  View error ids
                </button>
              </span>
            )}
          </div>
        </div>

        {/* ── Progress bar ── */}
        {hasFetching && (
          <div className="h-2 bg-press-hover rounded-full overflow-hidden mb-2.5">
            <div className="h-full rounded-full bg-navy transition-[width] duration-500" style={{ width: `${pct}%` }} />
          </div>
        )}

        {/* ── Footer text ── */}
        <div className="text-xs text-soft">
          {hasFetching
            ? `${initialCount - fetchingIds.length} of ${initialCount} patents ready · checking every 3s`
            : `All patents fetched · ${hasErrors ? `${errorIds.length} failed` : ''}`
          }
        </div>

        {/* ── Fetching IDs popup ── */}
        {showFetchPopup && (
          <div className="absolute top-[calc(100%_+_6px)] right-0 z-100 bg-white rounded-2xl px-4.5 py-4 shadow-pop min-w-65 max-w-95">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs text-navy font-semibold">
                Fetching IDs ({fetchingIds.length})
              </span>
              <button
                onClick={() => setShowFetchPopup(false)}
                className="bg-transparent border-0 cursor-pointer text-soft text-sm leading-none p-0"
              >
                ×
              </button>
            </div>
            <div className="flex flex-col gap-1.25 max-h-50 overflow-y-auto">
              {fetchingIds.map((id, i) => (
                <div key={id} className="flex items-center gap-2 py-1.25 px-2 rounded-lg bg-press border border-navy/14">
                  <span className="size-1.25 rounded-full bg-navy shrink-0 animate-pulse-dot" style={{ animationDelay: `${i * 0.1}s` }} />
                  <span className="text-xs text-navy break-all">
                    {id}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Error IDs popup ── */}
        {showErrorPopup && (
          <div className="absolute top-[calc(100%_+_6px)] right-0 z-100 bg-white rounded-2xl px-4.5 py-4 shadow-pop min-w-65 max-w-95">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs text-danger font-semibold">
                Error IDs ({errorIds.length})
              </span>
              <button
                onClick={() => setShowErrorPopup(false)}
                className="bg-transparent border-0 cursor-pointer text-soft text-sm leading-none p-0"
              >
                ×
              </button>
            </div>
            <div className="flex flex-col gap-1.25 max-h-50 overflow-y-auto">
              {errorIds.map((id) => (
                <div key={id} className="flex items-center gap-2 py-1.25 px-2 rounded-lg bg-danger-tint border border-danger/14">
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none"
                    stroke="var(--color-danger)" strokeWidth="2.5"
                    strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                    <line x1="18" y1="6" x2="6" y2="18"/>
                    <line x1="6" y1="6" x2="18" y2="18"/>
                  </svg>
                  <span className="text-xs text-danger break-all">
                    {id}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>

    </>
  );
}