// ===========================
// FILE: MatchCard.jsx
// Standalone component extracted from PatentDetailPage.jsx
// ===========================

import { patentApi } from '../../api/patentApi';

const MatchCard = ({ match, updatedAt, caseId, onSelect, onExclude }) => {
console.log('🃏 MatchCard — full match object:', JSON.stringify(match, null, 2));  // ← ADD THIS


  const isHigh         = match.riskLevel === 'high';
  const isMedium       = match.riskLevel === 'medium';
  const isProduct      = match.type === 'product';

  const handleExclude = async (e) => {
  e.stopPropagation();
  const confirmed = window.confirm('Do you really want to exclude this infringement?');
  if (!confirmed) return;

  try {
    console.log(`🚫 Excluding match [${match.type}]:`, match);
    onExclude?.(match.id); // ← parent handles everything
  } catch (err) {
    console.error('Failed to exclude infringement:', err.message);
    alert('Failed to exclude this infringement. Please try again.');
  }
};

  return (
    <div
      className={`list-row list-cols-match edge-card edge-${isHigh ? 'high' : isMedium ? 'medium' : 'low'}`}
      onClick={() => {
        console.log(`🔍 Selected match [${match.type}]:`, match);
        onSelect(match);
      }}
    >
      {/* ── Title, id, company and claim snippet ── */}
      <div className="row-main min-w-0">
        <div className="row-title">{match.title}</div>
        <div className="row-sub">
          {isProduct ? `Product: ${match.id}` : `Patent: ${match.id}`}
          {match.company && <> · Company: {match.company}</>}
        </div>
        {isProduct && match.claims?.length > 0 && (
          <div className="row-quote">“{match.claims[0].slice(0, 80)}…”</div>
        )}
      </div>

      {/* ── Type ── */}
      <span className="pd-type-pill row-type" data-type={isProduct ? 'product' : 'patent'}>
        {isProduct ? 'Product' : 'Patent'}
      </span>

      {/* ── Risk ── */}
      <span className={`status-dot ${isHigh ? 'high' : isMedium ? 'medium' : ''}`}>
        <span className="pcard-dot" />
        {typeof match.badge === 'string'
          ? match.badge.charAt(0).toUpperCase() + match.badge.slice(1)
          : match.badge}{' '}
        similarity
      </span>

      {/* ── Overlap score: only shown when score > 50 ── */}
      <div className="row-score">
        {match.score > 50 && (
          <div className="score" title="Overlap score">
            <b>{match.score}%</b>
            <div className="prog-track">
              <div className="prog-fill" style={{ width: `${match.score}%` }} />
            </div>
          </div>
        )}
      </div>

      {/* ── Timestamp ── */}
      <div className="row-when row-time">{updatedAt}</div>

      {/* ── Exclude and open buttons ── */}
      <div className="row-acts">
        <button
          className="card-ext hover:text-danger"
          aria-label="Exclude infringement"
          title="Exclude this infringement"
          onClick={handleExclude}
        >
          <svg
            width="16" height="16" viewBox="0 0 24 24"
            fill="none" stroke="currentColor" strokeWidth="1.8"
            strokeLinecap="round" strokeLinejoin="round"
          >
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
            <path d="M10 11v6M14 11v6" />
            <path d="M9 6V4h6v2" />
          </svg>
        </button>
        <button
          className="btn-export btn-sm"
          aria-label="Open"
          onClick={(e) => {
            e.stopPropagation();
            console.log(`🔍 Selected match [${match.type}]:`, match);
            onSelect(match);
          }}
        >
          Review
        </button>
      </div>
    </div>
  );
};

export default MatchCard;