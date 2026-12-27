// ===========================
// FILE: PatentDetailPage.jsx
// Fully responsive — mobile (320px+), tablet (768px+), desktop (1024px+)
// ===========================

//import { Clock, ArrowLeft, FileText, Calendar, User, Tag, Download, Trash2, RefreshCw, Search } from 'lucide-react';
import { Clock, ArrowLeft, FileText, Calendar, User, Tag, Download, Trash2, RefreshCw, Search, Info, ShoppingCart, AlertTriangle } from 'lucide-react';
import { useState, useEffect, useCallback, useRef } from 'react';
import { useStore } from '../../hooks/useStore';
import { useLocation, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useAuth } from '../../hooks/useAuth';
import InfringementModal from '../../components/dashboard/InfringementModal';
import DocumentModal from '../../components/dashboard/DocumentModal';    // ← NEW
import DashboardSidebar from '../../components/layout/DashboardSidebar';
import MatchCard from '../../components/dashboard/MatchCard';
import { patentApi, normalizeChartRowsToMap } from '../../api/patentApi';
import { deletePatent, updatePatent } from '../../store/slices/patentSlice';
import SearchLimitationEditor from '../../components/dashboard/SearchLimitationEditor';
import NotificationBell from '../../components/dashboard/NotificationBell';
import ClaimsMatrix from '../../components/dashboard/ClaimsMatrix';
import ContextEditor from '../../components/dashboard/ContextEditor';
import ClaimsEditor from '../../components/dashboard/ClaimsEditor';
import EditableInventorsRow from '../../components/dashboard/EditableInventorsRow';
import EditableTitleRow from '../../components/dashboard/EditableTitleRow';
import EditableKeywordsRow from '../../components/dashboard/EditableKeywordsRow';

import {
  isAnalysisCompleted,
  isAnalysisFailed,
  isAnalysisInFlight,
  isAnalysisUnknown,
  isAnalysisTerminal,
  getAnalysisProgressMessage,
  isAnalysisPartial,
} from '../../utils/infringementAnalysisStatus';

import InfringementAnalysisStatus from '../../components/dashboard/InfringementAnalysisStatus';



const getStatusShorthand = (status) => {
  status = String(status || '');
  if (status.includes('Expired'))   return 'Expired';
  if (status.includes('Patented'))  return 'Patented';
  if (status.includes('Abandoned')) return 'Abandoned';
  if (status.includes('-')) return status.split('-')[0];
  if (status.includes('_')) return status.split('_')[0];
  return status;
};

const formatDate = (dateString) => {
  if (!dateString) return 'Unknown';
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
};

const formatTimeAgo = (dateString) => {
  if (!dateString) return 'Unknown';
  const diffInSeconds = Math.floor((Date.now() - new Date(dateString)) / 1000);
  if (diffInSeconds < 60)     return 'Just now';
  if (diffInSeconds < 3600)   return `${Math.floor(diffInSeconds / 60)} minutes ago`;
  if (diffInSeconds < 86400)  return `${Math.floor(diffInSeconds / 3600)} hours ago`;
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`;
  return `${Math.floor(diffInSeconds / 604800)} weeks ago`;
};

const selectMainColor = (score) => {
  if (score >= 0.9) return 'var(--color-danger)';
  if (score >= 0.7) return '#FFA500';
  return 'var(--color-navy)';
};

const getRiskTerm = (score) => {
  if (score >= 0.9) return 'high';
  if (score >= 0.7) return 'medium';
  return 'low';
};

/*const calculateOverallRisk = (similarClaims = []) => {
  if (!similarClaims?.length) return 'low';
  const avg = similarClaims.reduce((sum, c) => sum + c.similarity_score, 0) / similarClaims.length;
  return getRiskTerm(avg);
};

const calculateOverlapScore = (similarClaims = []) => {
  if (!similarClaims?.length) return 0;
  const avg = similarClaims.reduce((sum, c) => sum + c.similarity_score, 0) / similarClaims.length;
  return Math.round(avg * 100 * 100) / 100;
};*/
// AFTER — mirrors InfringementModal exactly
const calculateOverlapScore = (items = []) => {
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

const calculateOverallRisk = (items = []) => {
  const score = calculateOverlapScore(items) / 100;
  if (score >= 0.9) return 'high';
  if (score >= 0.7) return 'medium';
  return 'low';
};
/*const calculateOverlapScore = (items = []) => {
  console.log('Calculating overlap score for items:', items);
  if (!Array.isArray(items) || items.length === 0) return 0;

  const hasCalculatedScore = items.some(
    (item) => item?.calculated_similarity_score !== undefined && item?.calculated_similarity_score !== null
  );
  console.log('Has calculated_similarity_score?', hasCalculatedScore);

  if (hasCalculatedScore) {
    console.log('🔍 Calculating overlap score using calculated_similarity_score for items:', items);
    // New format: use calculated_similarity_score
    const scores = items
      .map((item) => item?.calculated_similarity_score ?? item?.similarity_score ?? null)
      .filter((s) => s !== null && !isNaN(s));
    if (scores.length === 0) return 0;
    const average = scores.reduce((sum, s) => sum + s, 0) / scores.length;
    return Math.round(average * 100);
  } else {
    console.log('🔍 Calculating overlap score using similarity_score for items:', items);
    // Old format: use similarity_score only
    const avg = items.reduce((sum, c) => sum + (c.similarity_score || 0), 0) / items.length;
    return Math.round(avg * 100 * 100) / 100;
  }
};

const calculateOverallRisk = (items = []) => {
  if (!Array.isArray(items) || items.length === 0) return 'low';

  const hasCalculatedScore = items.some(
    (item) => item?.calculated_similarity_score !== undefined && item?.calculated_similarity_score !== null
  );

  if (hasCalculatedScore) {
    const score = calculateOverlapScore(items) / 100;
    if (score >= 0.9) return 'high';
    if (score >= 0.7) return 'medium';
    return 'low';
  } else {
    console.log('🔍 Calculating overall risk using similarity_score for items:', items);
    const avg = items.reduce((sum, c) => sum + (c.similarity_score || 0), 0) / items.length;
    return getRiskTerm(avg);
  }
};*/
// to format the source field by making it more human-readable (e.g. "uspto_bulk_import" → "US Patent Office Bulk Import")
const formatStatus = (str) => {
  if (!str) return '';
  return str
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

const getSourceName = (id = '') => {
  if (id.includes('uspto'))     return 'US Patent Office';
  if (id.includes('google'))    return 'Google';
  if (id.includes('espacenet')) return 'Espacenet';
  if (id.includes('local')) return 'Manual Entry';
  if (id.includes('freepatentsonline')) return 'Free Patents Online';
  return 'Patent Gap';
};

/** True when /infringement-chart should run (legacy or not yet embedding-scored). */
const needsInfringementChartApi = (caseInfringements) => {
  // No infringements → no chart needed at all
  if (!Array.isArray(caseInfringements) || caseInfringements.length === 0) {
    return false;

  }
  // Look inside the first infringement's nested infringements[]
  const nested = caseInfringements[0]?.infringements;
  // If there are no nested infringements → old format, needs API
  if (!Array.isArray(nested) || nested.length === 0) {
    return true;
  }
  // If the nested rows DON'T have calculated_similarity_score → old format, needs API
  return !('calculated_similarity_score' in nested[0]);
};

const flattenInfringementScoreRows = (caseInfringements) =>
  (caseInfringements || []).flatMap((entry) =>
    Array.isArray(entry?.infringements) ? entry.infringements : []
  );

 /* const flattenInfringementScoreRows = (caseInfringements) =>
  (caseInfringements || []).flatMap((entry) =>
    (entry.infringements || []).map(row => ({
      ...row,
      entry_id: entry.entry_title || entry.product_name || entry.case_id,
    }))
  );*/

//const buildClaimsChartFromStoredRows = (caseInfringements, parentClaims = []) =>
  //normalizeChartRowsToMap(flattenInfringementScoreRows(caseInfringements), parentClaims);
const buildClaimsChartFromStoredRows = (caseInfringements, parentClaims = []) => {
  const flattenedRows = flattenInfringementScoreRows(caseInfringements);
  console.log('🔎 flattenInfringementScoreRows output:', flattenedRows);
  console.log('🔎 flattened rows count:', flattenedRows.length);
  return normalizeChartRowsToMap(flattenedRows, parentClaims);
};

// ─────────────────────────────────────────────────────────────
// Normalise a raw infringement object into a consistent shape
// regardless of whether it came from the patent or product format.
//
// Patent format  → has entry_id, entry_title, entry_url
// Product format → has product_id, product_name, product_url
// ─────────────────────────────────────────────────────────────
// AFTER — mirrors InfringementModal's normaliseInfringement exactly,
// plus keeps the extra fields PatentDetailPage needs (badge, company, matchedClaims, _entryId)
const normaliseMatch = (m) => {
  if (!m) return null;

  
  const getMatchDate = (m) =>
    m?.last_updated || m?.updated_date || m?.date || m?.created_date || m?.updatedAt || null;

  const hasSimilarClaims = Array.isArray(m.similar_claims) && m.similar_claims.length > 0;
  const hasNestedInfringements = Boolean(m.case_id) && Array.isArray(m.infringements) && m.infringements.length > 0;

  if (hasNestedInfringements && !hasSimilarClaims) {
    console.log('entered 1');
    return {
      type:          'patent',
      title:         m.entry_title || m.title || `Case ${m.case_id}`,
      id:            m.case_id,
      url:           m.document_urls?.[0] || m.entry_url || null,
      source:        m.source || 'unknown',
      score:         calculateOverlapScore(m.infringements),
      badge:         calculateOverallRisk(m.infringements),
      riskLevel:     calculateOverallRisk(m.infringements),
      similarClaims: m.infringements,
      claims:        m.infringements.map(i => i.claim).filter(Boolean),
      company:       null,
      matchedClaims: m.infringements.map(i => i.claim).filter(Boolean),
      sameAsPatent:  m.same_as_patent || false,
      _isNestedCase: true,
      _entryId:      m.case_id,
      lastUpdated: getMatchDate(m),
    };
  }

  // ── Product format: has product_id ──
  if (m.product_id) {
    console.log('entered 2');
    return {
      type:          'product',
      title:         m.product_name || 'Untitled Product',
      id:            m.product_id   || 'N/A',
      url:           m.product_url  || null,
      source:        m.source       || 'unknown',
      score:         calculateOverlapScore(m.similar_claims),
      badge:         calculateOverallRisk(m.similar_claims),
      riskLevel:     calculateOverallRisk(m.similar_claims),
      similarClaims: m.similar_claims  || [],
      claims:        m.claims || m.similar_claims?.map(c => c.claim).filter(Boolean) || [],
      company:       null,
      matchedClaims: m.similar_claims?.map(c => c.claim) || null,
      _entryId:      m.product_id,
      lastUpdated: getMatchDate(m),
    };
  }
 console.log('entered 3');
  // ── Standard patent format: has entry_id / entry_title ──
  return {
    type:          'patent',
    title:         m.entry_title || m.title || 'Untitled',
    id:            m.entry_id   || m.patent || m.case_id || 'N/A',
    url:           m.document_urls?.[0] || m.documents?.[0]?.url || m.entry_url || m.url || null,
    source:        m.source || m.documents?.[0]?.source || 'unknown',
    score:         calculateOverlapScore(m.similar_claims),
    badge:         calculateOverallRisk(m.similar_claims),
    riskLevel:     calculateOverallRisk(m.similar_claims),
    similarClaims: m.similar_claims || [],
    claims: Array.isArray(m.claims) && m.claims.length > 0
        ? m.claims
        : m.similar_claims?.map(c => c.claim).filter(Boolean) ?? [],
    company:       m.company || null,
    matchedClaims: m.similar_claims?.map(c => c.claim) || null,
    sameAsPatent:  m.same_as_patent || false,
    _entryId:      m.entry_id || m.patent || m.case_id,
    lastUpdated: getMatchDate(m),
  };
};
// ─────────────────────────────────────────────────────────────
// Derive a human-readable label for an in-progress analysis status
// ─────────────────────────────────────────────────────────────
const getAnalysisStatusLabel = (status) => {
  return getAnalysisProgressMessage(status).title;
};

const InfoRowTooltip = ({ text }) => {
  const [visible, setVisible] = useState(false);
  const wrapRef = useRef(null);

  // True hover support (mouse/trackpad) vs touch — checked once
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

const InfoRow = ({ icon: Icon, label, value, tooltip }) => (
  <div className="pd-info-row">
    <div className="pd-info-label-wrap">
      <Icon size={13} color="var(--color-soft)" className="shrink-0" />
      <span className="pd-info-label">{label}</span>
      <InfoRowTooltip text={tooltip} />
    </div>
    <span className="pd-info-value">{value}</span>
  </div>
);



const SectionCard = ({ title, eyebrow, children, actions, tooltip }) => (
  <div className="pd-panel">
    <div className="sec-hd">
      <div className="sec-hd-left">
        <div>
          {eyebrow && <div className="sec-eye">{eyebrow}</div>}
          <div className="sec-title flex items-center gap-1.5">
            {title}
            {tooltip && <InfoRowTooltip text={tooltip} />}
          </div>
        </div>
      </div>
      {actions && <div className="sec-hd-right">{actions}</div>}
    </div>
    {children}
  </div>
);

// Display only: the 3 matches with the highest similarity. Hidden when there are no matches.
// Same rules as the full list: the score shows above 50, the level comes from riskLevel.
const TOP_MATCHES = 3;
const TopMatches = ({ matches, onSelect, onViewAll }) => {
  if (!matches.length) return null;
  const top = [...matches].sort((a, b) => (b.score ?? 0) - (a.score ?? 0)).slice(0, TOP_MATCHES);

  return (
    <section className="pd-panel pd-top" aria-label="Highest matches">
      <div className="sec-hd">
        <div className="sec-title">Highest matches</div>
        <span className="text-xs text-soft">{top.length} of {matches.length}</span>
      </div>
      {top.map((m, i) => (
        <div key={i} className={`pd-top-row edge-card edge-${['high', 'medium'].includes(m.riskLevel) ? m.riskLevel : 'low'}`}>
          <div className="min-w-0">
            <div className="pd-top-name">
              <span className="pd-top-title" title={m.title}>{m.title}</span>
              {m.score > 50 && <b title="Overlap score">{m.score}%</b>}
            </div>
            {m.score > 50 && (
              <div className="sim-track" aria-hidden="true">
                <div className={`sim-fill ${m.riskLevel}`} style={{ width: `${m.score}%` }} />
                <i className="left-[70%]" />
                <i className="left-[90%]" />
              </div>
            )}
            <div className="text-xs text-soft">
              {m.type === 'product' ? 'Product' : 'Patent'}, {m.riskLevel} similarity
            </div>
          </div>
          <button type="button" className="link-gold" aria-label={`Review ${m.title}`} onClick={() => onSelect(m)}>
            Review
          </button>
        </div>
      ))}
      {matches.length > TOP_MATCHES && (
        <button type="button" className="btn-export pd-top-all" onClick={onViewAll}>
          View all {matches.length} matches
        </button>
      )}
    </section>
  );
};

const SourceInfoModal = ({ matches, onClose }) => {
  const wrapRef = useRef(null);

  useEffect(() => {
    const handleKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const rows = (matches || []).map(m => ({
    name:   m.title || 'Untitled',
    type:   m.type === 'product' ? 'Product' : 'Patent',
    source: formatStatus(m.source || 'unknown'),
    score:  m.score ?? 0,
  }))
  .sort((a, b) => b.score - a.score); // highest similarity score first
  ;

  

  return (
    <div
      onClick={(e) => { if (e.target === wrapRef.current) onClose(); }}
      ref={wrapRef}
      className="fixed inset-0 z-1000 bg-ink/45 flex items-center justify-center p-5"
    >
      <div
        className="bg-white rounded-sheet w-full max-w-160 max-h-[80vh] flex flex-col shadow-modal overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between py-4 px-5 border-b border-b-line shrink-0">
          <div>
            <div className="text-xs text-soft mb-0.5">
              Infringement Analysis
            </div>
            <div className="text-lg font-semibold text-navy">
              Source info · {rows.length} match{rows.length !== 1 ? 'es' : ''}
            </div>
          </div>
          <button
            onClick={onClose}
            className="bg-transparent border-0 cursor-pointer p-1.5 rounded-lg text-soft flex items-center hover:text-ink"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto py-1 px-0">
          {rows.length === 0 ? (
            <p className="py-6 px-5 text-sm text-soft italic m-0">
              No matches available.
            </p>
          ) : (
            <>
              {/* Desktop/tablet table */}
              <table className="src-info-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Type</th>
                    <th>Source</th>
                    <th className="text-right">Overlap</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i}>
                      <td className="src-info-name">{r.name}</td>
                      <td>
                        <span className={`pd-type-pill`} data-type={r.type === 'Product' ? 'product' : 'patent'}>
                          {r.type}
                        </span>
                      </td>
                      <td>{r.source}</td>
                      <td className="text-right font-semibold">
                        {r.score}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Mobile stacked cards */}
              <div className="src-info-cards">
                {rows.map((r, i) => (
                  <div key={i} className="src-info-card">
                    <div className="src-info-card-top">
                      <span className="src-info-name">{r.name}</span>
                      <span className="font-semibold text-xs text-navy">
                        {r.score}%
                      </span>
                    </div>
                    <div className="flex gap-1.5 items-center">
                      <span className="pd-type-pill" data-type={r.type === 'Product' ? 'product' : 'patent'}>
                        {r.type}
                      </span>
                      <span className="text-xs text-soft">{r.source}</span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const ExportKindModal = ({ kind, onKindChange, counts, exporting, error, onExport, onClose }) => {
  const wrapRef = useRef(null);

  useEffect(() => {
    const handleKey = (e) => { if (e.key === 'Escape' && !exporting) onClose(); };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onClose, exporting]);

  const options = [
    { key: 'patent',  icon: <FileText size={22} strokeWidth={1.5} />, label: 'Patent report',  desc: 'Infringing patents found for this case', count: counts.patent  },
    { key: 'product', icon: <ShoppingCart size={22} strokeWidth={1.5} />, label: 'Product report', desc: 'Infringing products found for this case', count: counts.product },
  ];

  return (
    <div
      ref={wrapRef}
      onClick={(e) => { if (e.target === wrapRef.current && !exporting) onClose(); }}
      className="fixed inset-0 z-1000 bg-ink/45 flex items-center justify-center p-5"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Export report"
        className="bg-white rounded-sheet w-full max-w-115 shadow-modal overflow-hidden"
      >
        <div className="py-4 px-5 border-b border-b-line">
          <div className="text-xs text-soft mb-0.5">
            Export case
          </div>
          <div className="text-lg font-semibold text-navy">
            Which report do you want to export?
          </div>
        </div>

        <div className="py-4 px-5 flex flex-col gap-2.5">
          {options.map(opt => {
            const selected = kind === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                disabled={exporting}
                onClick={() => onKindChange(opt.key)}
                className={`flex items-center gap-3 text-left py-3 px-3.5 rounded-xl transition-colors ${exporting ? 'cursor-not-allowed' : 'cursor-pointer'} ${selected ? 'bg-press' : 'bg-white'}`} style={{ border: `1.5px solid ${selected ? 'var(--color-navy)' : 'var(--color-line)'}` }}
              >
                <span className="text-xl">{opt.icon}</span>
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-semibold text-ink">
                    {opt.label}
                  </span>
                  <span className="block text-xs text-soft mt-0.5">
                    {opt.desc}
                  </span>
                </span>
                <span className={`text-xs font-semibold py-0.5 px-2 rounded-full ${selected ? 'text-navy' : 'text-soft'} ${selected ? 'bg-tint' : 'bg-press'}`}>
                  {opt.count}
                </span>
                <span className="size-4 rounded-full shrink-0" style={{ border: `2px solid ${selected ? 'var(--color-navy)' : 'var(--color-soft)'}`, background: selected ? 'radial-gradient(var(--color-navy) 45%, transparent 50%)' : 'transparent' }} />
              </button>
            );
          })}

          {error && (
            <div className="bg-danger-tint border border-danger/20 rounded-xl py-2.25 px-3 text-xs text-danger">
              {error}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2.5 py-3 px-5 border-t border-t-line">
          <button className="btn-export" onClick={onClose} disabled={exporting}>
            Cancel
          </button>
          <button
            className={`btn-new ${exporting ? 'opacity-70' : 'opacity-100'}`}
            onClick={onExport}
            disabled={exporting || !kind}
          >
            {exporting ? (
              <><RefreshCw size={13} className="animate-spin" /> Exporting…</>
            ) : (
              <><Download size={13} /> Export PDF</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};



// Tabs on the patent page. They only show or hide sections that were on the page before.
const DETAIL_TABS = [
  { id: 'overview',  label: 'Overview' },
  { id: 'claims',    label: 'Claims' },
  { id: 'matches',   label: 'Potential matches' },
  { id: 'matrix',    label: 'Claim matrix' },
  { id: 'documents', label: 'Documents' },
];

const PatentDetailPage = () => {
  const [detailTab, setDetailTab] = useState('overview');
  const location = useLocation();
  const navigate  = useNavigate();
  const dispatch  = useDispatch();
  const { logout } = useAuth();
  const [searchParams] = useSearchParams();
  const [matchesExpanded, setMatchesExpanded] = useState(true); // collapsed by default
  const [claimsExpanded, setClaimsExpanded] = useState(true); // collapsed by default

  const [matchTypeFilter, setMatchTypeFilter] = useState('product'); // default: product

  const [sortBy, setSortBy] = useState('score'); // 'score' | 'updated'

  const caseIdFromUrl = searchParams.get('id');
  const projectData   = location.state || {};
  const caseId        = caseIdFromUrl || projectData.id;

  const [uploadingDoc, setUploadingDoc] = useState(false);
  const fileInputRef   = useRef();

  const [sourceInfoOpen, setSourceInfoOpen] = useState(false);

  // ── Export case popup ──
  const [exportOpen,  setExportOpen]  = useState(false);
  const [exportKind,  setExportKind]  = useState('product');
  const [exporting,   setExporting]   = useState(false);
  const [exportError, setExportError] = useState(null);
  
  const { patents } = useStore();

  
  const handleAddDocument = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          setUploadingDoc(true);
          const result = await patentApi.uploadFileToCase(caseId, file);
          if (result) { // ← guard: only add if upload actually returned data
            setCaseData(prev => ({
              ...prev,
              documents: [...(prev?.documents || []), result],
            }));
          }
        } catch (err) {
          alert(`Upload failed: ${err?.message || 'Unknown error'}`);
        } finally {
          setUploadingDoc(false);
          e.target.value = '';
        }
    };

  

  const [caseData,        setCaseData]        = useState(null);
  const [pageLoading,     setPageLoading]     = useState(true);
  const [chartLoading,    setChartLoading]    = useState(false);
  const [pageError,       setPageError]       = useState(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisStatus,  setAnalysisStatus]  = useState('idle');
  const [selectedMatch,   setSelectedMatch]   = useState(null);
  const [sidebarOpen,     setSidebarOpen]     = useState(false);
  const [activeItem,      setActiveItem]      = useState('projects');
  // ── CHANGED: replaced loadingDocIndex with docModalIndex ──────────────── //
  const [docModalIndex,   setDocModalIndex]   = useState(null); // null = closed

  // ── Ref for the background polling interval ──
  const pollIntervalRef = useRef(null);
  // Ignore stale chart responses when caseId changes mid-flight
  const chartLoadGenRef = useRef(0);
  // Case Information column — ContextEditor clamps description to this height
  const caseInfoColRef = useRef(null);

  const mappedPatentsForBell = patents.patents.map(p => {
    /*const lastViewed  = p.last_viewed  ? new Date(p.last_viewed)  : null;
    const lastUpdated = p.last_updated || p.updated_date || p.lastUpdated;
    const hasUpdates = lastUpdated && lastViewed
      ? new Date(lastUpdated) > lastViewed
      : false;  // ← if either is missing, no badge*/
     /* const lastViewed  = p.last_viewed  ? new Date(p.last_viewed)  : null;

      const rawUpdated  = p.last_updated || p.updated_date || p.lastUpdated;

      // Normalize RFC 2822 → safe ISO string before parsing
      const lastUpdated = rawUpdated
        ? new Date(rawUpdated.replace(/^(\w+), (\d+) (\w+) (\d+) ([\d:]+) GMT$/, '$4-$3-$2T$5Z'))
        : null;

      // Guard against NaN from bad date strings
      const isValid = (d) => d instanceof Date && !isNaN(d);

      const hasUpdates = isValid(lastUpdated) && isValid(lastViewed)
        ? lastUpdated > lastViewed
        : false;*/
        const MONTHS = {
                    Jan:'01', Feb:'02', Mar:'03', Apr:'04', May:'05', Jun:'06',
                    Jul:'07', Aug:'08', Sep:'09', Oct:'10', Nov:'11', Dec:'12'
                  };

                 /* const parseRFC2822 = (str) => {
                    // "Sat, 23 May 2026 10:06:53 GMT"
                    const m = str.match(/^(\w+), (\d+) (\w+) (\d+) ([\d:]+) GMT$/);
                    if (!m) return null;
                    const [, , day, mon, year, time] = m;
                    const mm = MONTHS[mon];
                    if (!mm) return null;
                    return new Date(`${year}-${mm}-${day.padStart(2, '0')}T${time}Z`);
                  };

                  const lastViewed  = p.last_viewed  ? new Date(p.last_viewed)  : null;
                  const rawUpdated  = p.last_updated || p.updated_date || p.lastUpdated;
                  const lastUpdated = rawUpdated ? parseRFC2822(rawUpdated) : null;*/

                  const parseAnyDate = (str) => {
                  if (!str) return null;
                  // Try RFC 2822: "Sun, 24 May 2026 17:22:54 GMT"
                  const m = str.match(/^(\w+), (\d+) (\w+) (\d+) ([\d:]+) GMT$/);
                  if (m) {
                    const [, , day, mon, year, time] = m;
                    const mm = MONTHS[mon];
                    if (!mm) return null;
                    return new Date(`${year}-${mm}-${day.padStart(2, '0')}T${time}Z`);
                  }
                  // Fallback: ISO or any other format new Date() can handle
                  const d = new Date(str);
                  return isNaN(d.getTime()) ? null : d;
                };

                const lastViewed  = p.last_viewed  ? parseAnyDate(p.last_viewed)  : null;
                 const rawUpdated  = p.last_updated || p.updated_date || p.lastUpdated;
                const lastUpdated = rawUpdated     ? parseAnyDate(rawUpdated)      : null;
                 console.log(`⏰ Patent ${p._id}: last_viewed="${p.last_viewed}" →`, lastViewed, '; last_updated=', rawUpdated, '→', lastUpdated);

                  const isValid = (d) => d instanceof Date && !isNaN(d);
                  const analysisCompleted = isAnalysisCompleted(p.infringement_analysis_status);

                
                    // Instead of strict greater-than:
                const hasUpdates = analysisCompleted && isValid(lastUpdated) && isValid(lastViewed)
                  ? (lastUpdated - lastViewed) > 2000  // only flag if > 2 seconds difference
                  : false;

                /*  const hasUpdates = isValid(lastUpdated) && isValid(lastViewed)
                    ? lastUpdated > lastViewed
                    : false;*/

    return {
      id:             p._id,
      title:          p.title || p.name || 'Untitled Project',
      //patentNumber:   p.patentId || String(p._id || '').split('_')[1] || 'N/A',
      patentNumber: p.patentId || (p._id ? String(p._id).split('_').pop() : 'N/A'),
      status:         p.status,
      updatedAt:      p.lastUpdated || p.updated_date || p.created_date,
      inventors:      p.inventors,
      filedDate:      p.filedDate || p.filed_date,
      keywords:       p.keywords,
      description:    p.description,
      matchesCount:   p.matchCount || p.match_count || 0,
      documentsCount: p.documentsCount,
      progress:       0,
      hasUpdates,     // ← replaces Boolean(p.last_updated || p.updated_date)
    };
  });

  //console.log('📊 Raw patent fields:', patents.patents[0]);
  //console.log('📋 All statuses notification bell:', mappedPatentsForBell.map(p => ({ title: p.title, status: p.status, id: p.patentNumber, updates: p.hasUpdates, last_viewed: p.last_viewed, last_updated: p.last_updated })));
  


  const title          = caseData?.title    || projectData.title        || 'Untitled Case';
  const displayTitle = caseData?.alias?.trim() ? caseData.alias : title;
  //const patentNumber   = caseData?.patentId || projectData.patentNumber || caseData?._id?.split('_')[1] || 'N/A';
  const patentNumber = caseData?.patentId || (caseData?._id ? String(caseData._id).split('_').pop() : 'N/A');
  const status         = getStatusShorthand(caseData?.status || projectData.status || 'draft');
  const updatedAt      = caseData ? formatTimeAgo(caseData.updated_date || caseData.created_date) : (projectData.updatedAt || '—');
 // const inventors      = caseData?.inventors?.join(', ') || projectData.inventors || 'Not specified';
 const inventors = Array.isArray(caseData?.inventors)
  ? caseData.inventors.join(', ')
  : caseData?.inventors || projectData.inventors || 'Not specified';
  const filedDate      = formatDate(caseData?.filingDate || caseData?.filedAt) || projectData.filedDate || '—';
  //const keywords       = caseData?.keywords?.map(k => k.charAt(0).toUpperCase() + k.slice(1)).join(', ') || projectData.keywords || 'No keywords available';
  const keywords = Array.isArray(caseData?.keywords)
  ? caseData.keywords.map(k => k.charAt(0).toUpperCase() + k.slice(1)).join(', ')
  : caseData?.keywords || projectData.keywords || 'No keywords available';
  const source         = caseData?.source || projectData.source || 'Unknown source';
  const description    = caseData?.context || caseData?.description || projectData.description || 'No description available';
  //const matchesCount   = caseData?.infringements?.length ?? projectData.matchesCount ?? 0;
  
  const documentsCount = caseData?.documents?.length || projectData.documentsCount || 0;
  const isProcessing   = (caseData?.status || '').toLowerCase().includes('processing');
  const claimsChart    = caseData?.claimsChart || {};
  //const infringementAnalysisStatus = caseData?.infringementAnalysisStatus || 'unknown';
  const infringementAnalysisStatus = caseData?.infringement_analysis_status || 'unknown';

  

  const patentStatusFlags  = caseData?.patent_status_flags  || {};
  const productStatusFlags = caseData?.product_status_flags || {};
  const patentTimeTaken    = caseData?.patent_analysis_time_taken  || null;
  const productTimeTaken   = caseData?.product_analysis_time_taken || null;
  const lastAnalysisDate   = caseData?.last_infringement_analysis_date || null;
  console.log(' lastAnalysisDate:', lastAnalysisDate);

  //const displayClaims = caseData?.claims || [];
  /*const rawClaims = caseData?.claims;
const displayClaims = rawClaims
  ? (Array.isArray(rawClaims) ? rawClaims : Object.keys(rawClaims))
  : [];*/

  const rawClaims = caseData?.claims;

// true when claims come in as a flat string array ──
const isFlatClaimsArray = Array.isArray(rawClaims);

  // Derive which claim types actually exist in the claims data
  const presentClaimTypes = (() => {
  if (!rawClaims) return null;
  const values = Array.isArray(rawClaims)
    ? rawClaims
    : Object.values(rawClaims);
  const types = values
    .map(v => (typeof v === 'object' && v !== null ? v?.claim_type : null))
    .filter(Boolean)
    .map(t => 
      String(t)
        .toLowerCase()
        .trim()
        .replace(/_claim$/, '')   // ← strip trailing _claim: 'independent_claim' → 'independent'
        .replace(/\s+claim$/, '') // ← also handle 'independent claim' → 'independent'
    );
  return types.length > 0 ? [...new Set(types)] : null;
})();

  console.log('🏷️ presentClaimTypes:', presentClaimTypes);
console.log('🚩 patentStatusFlags:', patentStatusFlags);
console.log('🚩 productStatusFlags:', productStatusFlags);

// displayClaims: always a flat string array used for the legacy ClaimsMatrix tab
// and for the ClaimsEditor. If claims is an object {"0":{documented_claim,...}},
// pull the documented_claim string for each entry.
const displayClaims = (() => {
  if (!rawClaims) return [];
  if (Array.isArray(rawClaims)) return rawClaims;
  // Object form: {"0":{documented_claim, market_language_claim}, ...}
  return Object.values(rawClaims).map(v =>
    typeof v === 'object' ? (v.documented_claim ?? String(v)) : String(v)
  );
})();

  //const displayClaims = caseData?.claims || [];
console.log('🧾 displayClaims at render:', displayClaims, typeof displayClaims, displayClaims?.length);





  const realMatches = caseData?.infringements || [];


  
    const rawPotentialMatches = realMatches.length > 0
    ? realMatches.map(m => {
        const normalised = normaliseMatch(m);
        console.log(`🔍 [${normalised.type.toUpperCase()}] Normalised match789:`, normalised);
        return normalised;
      })
    : [];

    // ── Dedupe by id (case_id / product_id / entry_id) — keep first occurrence only.
    // Prevents the same patent/product rendering twice as separate MatchCards
    // when the same id appears more than once in realMatches (e.g. duplicate
    // infringement records from a re-run analysis that got appended instead
    // of replaced upstream). Items with no usable id (undefined/null/'N/A')
    // are never deduped against each other — better to over-show than to
    // silently drop a real match because of a missing id.
    const seenMatchIds = new Set();
    const potentialMatches = rawPotentialMatches.filter(m => {
      const key = m?.id ?? m?._entryId;
      if (key === undefined || key === null || key === 'N/A') return true;
      if (seenMatchIds.has(key)) {
        console.log('🚫 Dropping duplicate match id:', key, m?.title);
        return false;
      }
      seenMatchIds.add(key);
      return true;
    });

    console.log('🃏 All potential matches (deduped):', JSON.stringify(potentialMatches, null, 2));

    //const filteredMatches = potentialMatches.filter(m => m.type === matchTypeFilter);

    const filteredMatches = potentialMatches
      .filter(m => m.type === matchTypeFilter)
      .slice() // don't mutate potentialMatches
      .sort((a, b) => {
        if (sortBy === 'score') {
          return (b.score ?? 0) - (a.score ?? 0); // highest similarity first
        }
        // sortBy === 'updated'
        const aTime = a.lastUpdated ? new Date(a.lastUpdated).getTime() : 0;
        const bTime = b.lastUpdated ? new Date(b.lastUpdated).getTime() : 0;
        return bTime - aTime; // most recent first
      });


    // always shows matches if they exist
    const shouldShowMatches = realMatches.length > 0;
    const shouldShowEmpty   = !analysisLoading && realMatches.length === 0;

    const matchesCount   = potentialMatches.length;
  /*const realMatches = (caseData?.infringements || []).filter(
      infringement => !new Set(caseData?.excluded_case_ids ?? []).has(infringement.case_id)
    );*/
  console.log('📋 Raw infringements from API:', realMatches);

  console.log('🔢 total:', realMatches.length);
console.log('🔢 nested-case (case_id + infringements[]):',
  realMatches.filter(i => i.case_id && Array.isArray(i.infringements) && i.infringements.length > 0).length);
console.log('🔢 nested-case but EMPTY infringements[]:',
  realMatches.filter(i => i.case_id && Array.isArray(i.infringements) && i.infringements.length === 0).length);
console.log('🔢 product_id:', realMatches.filter(i => i.product_id).length);
console.log('🔢 standard patent (entry_id, no nested infringements[]):',
  realMatches.filter(i => !i.product_id && !(i.case_id && Array.isArray(i.infringements)) && (i.entry_id || i.patent || i.case_id)).length);

 /* const potentialMatches = realMatches.length > 0
    ? realMatches.map(m => {
        const normalised = normaliseMatch(m);
        console.log(`🔍 [${normalised.type.toUpperCase()}] Normalised match789:`, normalised);
        return normalised;
      })
    : [];

    console.log('🃏 All potential matches:', JSON.stringify(potentialMatches, null, 2));

    const filteredMatches = potentialMatches.filter(m => m.type === matchTypeFilter);*/

    // iaIsInFlight is only used for the polling — keep it for that
    /*const iaStatus     = String(infringementAnalysisStatus || '').toLowerCase();
    const iaIsCompleted = iaStatus === 'completed';
    const iaIsUnknown  = iaStatus === 'unknown' || iaStatus === 'none' || iaStatus === '';
    const iaIsInFlight = !iaIsCompleted && !iaIsUnknown;*/

    const iaIsCompleted = isAnalysisCompleted(infringementAnalysisStatus);
    const iaIsUnknown   = isAnalysisUnknown(infringementAnalysisStatus);
    const iaIsFailed    = isAnalysisFailed(infringementAnalysisStatus);
   // const iaIsInFlight  = isAnalysisInFlight(infringementAnalysisStatus);
    const hasActiveStage = (flags) =>
      Object.values(flags || {}).some(v => v === 'Started');

    const iaIsInFlight = isAnalysisInFlight(infringementAnalysisStatus)
      || hasActiveStage(patentStatusFlags)
      || hasActiveStage(productStatusFlags);
        const iaProgressMsg = getAnalysisProgressMessage(infringementAnalysisStatus);

    console.log('⚖️ infringementAnalysisStatus:', infringementAnalysisStatus, '; iaIsCompleted:', iaIsCompleted, '; iaIsUnknown:', iaIsUnknown, '; iaIsInFlight:', iaIsInFlight, '; iaProgressMsg:', iaProgressMsg);

        const loadCase = useCallback(async () => {
          const c = await patentApi.getCaseById(caseId);
          console.log('📦 Loaded case data:', c);
          if (!c) {
            console.warn('⚠️ loadCase: getCaseById returned null');
            return null;
          }
          // Claim matrix / infringement-chart is loaded separately so the page
          // can paint without waiting on scoring + feature-matrix work.
          return c;
        }, [caseId]);

  const loadClaimsChart = useCallback(async (c) => {
    if (!c || !caseId) {
      setChartLoading(false);
      return;
    }

    const hasInfringements = Array.isArray(c?.infringements) && c.infringements.length > 0;
    const hasClaims2 = c?.claims && (
      (Array.isArray(c.claims) && c.claims.length > 0) ||
      (typeof c.claims === 'object' && Object.keys(c.claims).length > 0)
    );

    console.log('🔍 hasInfringements:', hasInfringements, '; hasClaims2:', hasClaims2);

    if (!hasInfringements || !hasClaims2) {
      setChartLoading(false);
      return;
    }

    const gen = ++chartLoadGenRef.current;

    if (!needsInfringementChartApi(c.infringements)) {
      console.log('🟢 needsInfringementChartApi = FALSE → using stored rows');
      const chart = buildClaimsChartFromStoredRows(c.infringements, c.claims);
      console.log('📊 chart output (from stored rows):', JSON.stringify(chart, null, 2));
      if (gen !== chartLoadGenRef.current) return;
      if (Object.keys(chart).length > 0) {
        setCaseData(prev => (prev ? { ...prev, claimsChart: chart } : prev));
      }
      // Continue to the chart API so feature_matrix is always generated.
    }

    console.log('🟡 needsInfringementChartApi = TRUE → calling API (non-blocking)');
    setChartLoading(true);
    try {
      const chartPromise = patentApi.getInfringementChart(caseId);
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Chart timeout')), 300000)
      );
      const chart = await Promise.race([chartPromise, timeoutPromise]);
      console.log('📊 chart output:', JSON.stringify(chart, null, 2));
      if (gen !== chartLoadGenRef.current) return;

      // Re-fetch so ClaimsMatrix picks up nested scores persisted by the chart API
      let refreshed = null;
      try {
        refreshed = await patentApi.getCaseById(caseId);
      } catch (refreshErr) {
        console.warn('Chart post-refresh skipped:', refreshErr?.message);
      }
      if (gen !== chartLoadGenRef.current) return;

      setCaseData(prev => {
        if (!prev) return prev;
        const base = refreshed || prev;
        return {
          ...base,
          claimsChart:
            chart && Object.keys(chart).length > 0
              ? chart
              : (prev.claimsChart || {}),
        };
      });
    } catch (e) {
      console.warn('Chart load skipped:', e.message);
      console.error('📛 Full chart error:', e);
    } finally {
      if (gen === chartLoadGenRef.current) setChartLoading(false);
    }
  }, [caseId]);

  const fetchCaseDetails = useCallback(async () => {
    if (!caseId) { setPageLoading(false); setChartLoading(false); return; }
    try {
      setPageLoading(true);
      setChartLoading(false);

      //  Timeout the entire load if it takes more than 15s, to avoid hanging the UI indefinitely
      //const c = await loadCase();
      const c = await Promise.race([
        loadCase(),
       /* new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Loading timed out after 20s')), 20000)
        )*/
       new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Loading timed out after 5 minutes')), 5 * 60 * 1000)
        )
      ]);

      if (!c) { 
      setPageError('Could not load case data. Please try again.');
      return;
    }

    
      setCaseData(c);
      // Eager spinner when the chart API will run (avoids a one-frame empty matrix flash)
      const hasInfringements = Array.isArray(c?.infringements) && c.infringements.length > 0;
      const hasClaims2 = c?.claims && (
        (Array.isArray(c.claims) && c.claims.length > 0) ||
        (typeof c.claims === 'object' && Object.keys(c.claims).length > 0)
      );
      if (hasInfringements && hasClaims2 && needsInfringementChartApi(c.infringements)) {
        setChartLoading(true);
      }
      // Kick off claim matrix work without blocking page paint
      void loadClaimsChart(c);

      console.log('🔍 last_viewed from DB:', c?.last_viewed);  // ← add this
        console.log('🔍 last_updated from DB:', c?.last_updated);
        console.log('⚖️ hasUpdates should be:', 
          c?.last_updated && c?.last_viewed 
            ? new Date(c.last_updated) > new Date(c.last_viewed) 
            : 'missing one of the fields'
        );


      console.log('🆔 caseData._id:', c?._id);           
      console.log('🏷️ getSourceName result:', getSourceName(c?._id || ''));     

      
      console.log('🗂️ caseData keys:', Object.keys(c));
      console.log('🗂️ caseData.claims:', c?.claims);
      console.log('🗂️ caseData.infringements:', c?.infringements);
      console.log('🗂️ caseData.documents:', c?.documents);
      console.log('🗂️ caseData.infringementAnalysisStatus:', c?.infringement_analysis_status);
      console.log('🗂️ FULL caseData:', JSON.stringify(c, null, 2));

      


        //  Add  for infringement analysis display
      console.log('🔍 status:', c?.status);
      console.log('🔍 infringementAnalysisStatus:', c?.infringement_analysis_status);
      console.log('🔍 infringements count:', c?.infringements?.length);
      console.log('🔍 infringements sample:', c?.infringements?.[0]);



    } catch (err) {
      console.error('Error fetching case details:', err);
      setPageError(err?.message || 'Failed to load case');
    } finally {
      setPageLoading(false);
    }
  }, [caseId, loadCase, loadClaimsChart]);

  const pollCaseDetails = useCallback(async () => {
    if (!caseId) return;
    try {
      const c = await loadCase();
      console.log('🔄 Poll — infringementAnalysisStatus:', c?.infringement_analysis_status);
      // Preserve in-memory claimsChart until a dedicated chart refresh replaces it
      setCaseData(prev => (c ? { ...c, claimsChart: prev?.claimsChart || c.claimsChart || {} } : prev));

      if (isAnalysisTerminal(c?.infringement_analysis_status)) {
        console.log('✅ Poll: analysis reached terminal state — stopping interval');
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
        void loadClaimsChart(c);
      }
    } catch (err) {
      console.warn('Poll error (non-fatal):', err?.message);
    }
  }, [caseId, loadCase, loadClaimsChart]);


useEffect(() => {
  const status = caseData?.infringement_analysis_status;
  const shouldPoll =
    !pageLoading &&
    (analysisLoading || isAnalysisInFlight(status));

  if (shouldPoll && !pollIntervalRef.current) {
    pollIntervalRef.current = setInterval(pollCaseDetails, 15 * 1000);
  }

  if (!shouldPoll && pollIntervalRef.current) {
    clearInterval(pollIntervalRef.current);
    pollIntervalRef.current = null;
  }

  return () => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
  };
}, [analysisLoading, pageLoading, pollCaseDetails, caseData?.infringement_analysis_status]);

  useEffect(() => { fetchCaseDetails(); }, [fetchCaseDetails]);


  // ── Last Viewed tracking ─────────────────────────────────────
useEffect(() => {
  if (!caseId || pageLoading) return;

console.log('📅 Tracking last_viewed for caseId:', caseId);
  const updateLastViewed = () => {
    const timestamp = new Date().toISOString();
    patentApi.updateCase(caseId, {
      last_viewed: timestamp,
    })
    .then(res => {
      //console.log('✅ last_viewed updated successfully:', res);
      //console.log('📅 last_viewed set to:', timestamp);
      dispatch(updatePatent({ _id: caseId, last_viewed: timestamp }));
    })
    .catch(err => {
      console.warn('Failed to update last_viewed:', err.message);
    });
  };

  // ── 1. On page open ──────────────────────────────────────────
  updateLastViewed();

  // ── 2. Browser close / tab close / refresh ───────────────────
  const handleBeforeUnload = () => {
    const blob = new Blob(
      [JSON.stringify({ _id: caseId, last_viewed: new Date().toISOString() })],
      { type: 'application/json' }
    );
    navigator.sendBeacon('/api/update-patent', blob);
  };
  window.addEventListener('beforeunload', handleBeforeUnload);

  // ── 3. Browser back button ───────────────────────────────────
  const handlePopState = () => updateLastViewed();
    window.addEventListener('popstate', handlePopState);

    return () => {
      // ── 4. React Router navigation (your Back button, Link, navigate) ──
     // updateLastViewed();
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('popstate', handlePopState);
    };
  }, [caseId, pageLoading]); // ← only re-runs if caseId changes

  // ── Auto-reset analysis status to 'completed' when stale or both pipelines done ──
useEffect(() => {
  if (!caseData || pageLoading) return;

  const currentStatus = caseData?.infringement_analysis_status || 'unknown';
  const pTaken  = caseData?.patent_analysis_time_taken;
  const prTaken = caseData?.product_analysis_time_taken;
  const lastDate = caseData?.last_infringement_analysis_date;

  const bothTimeTakenPresent =
    pTaken  != null && pTaken  !== '' &&
    prTaken != null && prTaken !== '';

  // ── Case 1: both pipelines have a recorded finish time → definitely done ──
  const bothDone = bothTimeTakenPresent;

  // ── Case 2: status is stuck on a partial state ──
  const isStuckPartial = isAnalysisPartial(currentStatus);

  // ── Case 3: last analysis date is older than 6 hours → stale, reset it ──
  const isOlderThan6h = lastDate
    ? (Date.now() - new Date(lastDate).getTime()) > 6 * 60 * 60 * 1000
    : false; // null lastDate = never run → don't reset

  const shouldReset = bothDone || isStuckPartial || isOlderThan6h;

  if (!shouldReset) return;
  if (currentStatus === 'completed') return; // already correct, skip API call

  console.log('🔄 Resetting analysis status → completed', {
    bothDone, isStuckPartial, isOlderThan6h,
    currentStatus, pTaken, prTaken, lastDate,
  });

 patentApi.updateCase(caseId, {
    infringement_analysis_status: 'completed',
    patent_status_flags: {},
    product_status_flags: {},
  })
    .then(() => setCaseData(prev => ({
      ...prev,
      infringement_analysis_status: 'completed',
      patent_status_flags: {},
      product_status_flags: {},
    })))
    .catch(err => console.warn('Failed to reset analysis status:', err.message));

}, [
  caseId,
  pageLoading,
  caseData?.infringement_analysis_status,
  caseData?.last_infringement_analysis_date,
  caseData?.patent_analysis_time_taken,
  caseData?.product_analysis_time_taken,
]);

  const beginSimilarityAnalysis = async () => {
    const keywords = caseData?.keywords       || [];
    const urls     = caseData?.documents?.map(d => d.url) || [];
    const context  = caseData?.context        || caseData?.description || '';
    const country  = caseData?.countries?.[0] || 'US';
   // const claims   = (caseData?.claims?.length > 0) ? caseData.claims : ['No claims available'];
    const claimsPayload = caseData?.claims;
    const claims = (() => {
      if (!claimsPayload) return ['No claims available'];
      if (Array.isArray(claimsPayload) && claimsPayload.length > 0) return claimsPayload;
      if (typeof claimsPayload === 'object') {
        const flat = Object.values(claimsPayload)
          .map(v => typeof v === 'object' ? (v.documented_claim ?? String(v)) : String(v))
          .filter(Boolean);
        return flat.length > 0 ? flat : ['No claims available'];
      }
      return ['No claims available'];
    })();
    //const owners   = caseData?.inventors || caseData?.companies || [];
     const owners = (() => {
     const base = caseData?.inventors || [];
      if (base.length > 0) return base;
      // Fallback: pull from assignee and applicant when inventors is empty
      return [
          ...(Array.isArray(caseData?.applicant)
            ? caseData.applicant
            : caseData?.applicant ? [caseData.applicant] : []),
          ...(Array.isArray(caseData?.companies)
            ? caseData.companies
            : caseData?.companies ? [caseData.companies] : []),
        ].filter(Boolean);
    })();
    const source   = caseData?.source || '';

    console.log('🔍 Analysis payload:', { keywords, document_urls: urls, context, country, claims, owners });

    if (!keywords?.length || !urls?.length) {
      alert('Cannot run analysis: missing keywords or documents.');
      return;
    }

    setAnalysisLoading(true);
    setAnalysisStatus('infringement');

    const optimisticUpdate = {
      infringement_analysis_status: 'processing',
      patent_status_flags: {},
      product_status_flags: {},
      patent_analysis_time_taken: null,
      product_analysis_time_taken: null,
      last_infringement_analysis_date: new Date().toISOString(),
    };

    setCaseData(prev => ({ ...prev, ...optimisticUpdate }));

    // push it to the backend too, so polling doesn't overwrite with stale data
    patentApi.updateCase(caseId, optimisticUpdate).catch(err =>
      console.warn('Failed to persist optimistic analysis start:', err.message)
    );


    try {
      const analysisData  = await patentApi.getInfringementAnalysis(
        caseId, keywords, urls, context, country, claims, owners
      );

      // ── GUARD ──
      if (!analysisData) {
        console.error('❌ getInfringementAnalysis returned undefined/null');
        alert('Analysis returned no data. Please check the API.');
        return;
      }

      console.log('✅ Raw analysisData:', JSON.stringify(analysisData, null, 2));
      // ── END GUARD ──


      const infringements = analysisData.similar_infringements || [];
      const newClaims     = analysisData.claims || [];

      //await patentApi.updateCase(caseId, { infringements, claims: newClaims });

      let claimsChart = {};
      if (newClaims.length > 0 && infringements.length > 0) {
       console.log('📊 Determining how to build claims chart for caseId:', caseId);
        if (needsInfringementChartApi(infringements)) {
          console.log('📊 Fetching claims chart from API for caseId:', caseId);
          try {
           claimsChart = await patentApi.getInfringementChart(caseId, newClaims) || {};
          } catch (e) { console.warn('Claims chart unavailable', e); }
        } else {
          console.log('📊 Building claims chart from stored rows for caseId:', caseId);
           claimsChart = buildClaimsChartFromStoredRows(infringements, newClaims);
        }
      }

      setCaseData(prev => ({ ...prev, infringements, claims: newClaims, claimsChart,infringement_analysis_status: analysisData.infringement_analysis_status || prev.infringement_analysis_status, }));
      dispatch(updatePatent({ _id: caseId, infringements, claims: newClaims }));

    } catch (err) {
      console.error('Analysis failed:', err);

      if (err?.response) {
        console.error('❌ Response error:', {
          status:     err.response.status,
          statusText: err.response.statusText,
          data:       err.response.data,
          headers:    err.response.headers,
        });
      } else if (err?.request) {
        console.error('📡 No response received:', {
          message:     err.message,
          code:        err.code,
          url:         err.config?.url,
          method:      err.config?.method,
          baseURL:     err.config?.baseURL,
          timeout:     err.config?.timeout,
          requestData: err.config?.data,
        });
      } else {
        console.error('⚙️ Request setup error:', err.message);
      }

      const msg         = err?.response?.data?.message || err?.message || 'Unknown error';
      const isRateLimit = msg.toLowerCase().includes('rate') || msg.includes('429');
      //alert(isRateLimit ? 'Rate limit hit, please wait.' : `Analysis failed: ${msg}`);
      // ── ADD THIS: on error reset status so UI doesn't show stale failed state ──
      setCaseData(prev => ({
        ...prev,
        infringement_analysis_status: 'failed',
      }));
    } finally {
      setAnalysisLoading(false);
      setAnalysisStatus('idle');
    }
  };

    // Opens the popup; preselects whichever tab the user is currently viewing
  const exportCase = () => {
    setExportError(null);
    setExportKind(matchTypeFilter);
    setExportOpen(true);
  };

  const handleExportConfirm = async () => {
    if (!caseId || !exportKind || exporting) return;
    setExporting(true);
    setExportError(null);

    try {
      const { blob, filename } = await patentApi.exportAllInfringementsReport(caseId, exportKind);

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename || `${exportKind}-infringement-report_${patentNumber}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => window.URL.revokeObjectURL(url), 1000);

      setExportOpen(false);
    } catch (err) {
      console.error('Export case failed:', err);
      setExportError(err?.message || 'Failed to export report');
    } finally {
      setExporting(false);
    }
  };

  const deleteCase = async () => {
    if (!window.confirm('Are you sure you want to delete this case? This action cannot be undone.')) return;
    try {
      await patentApi.deleteCase(caseId);
      dispatch(deletePatent(caseId));
      navigate('/dashboard');
    } catch (err) { alert(`Error: ${err?.message}`); }
  };
  const classifyDocUrl = (url = '') => {
  const firstHalf = url.split('.')[0]; // everything before the first dot
  if (firstHalf.includes('uspto'))      return 'uspto';
  if (firstHalf.includes('document/')) return 'local';
  return 'external';
};

  // ── CHANGED: just sets the modal index — no blob fetch ────────────────── //
  const openDocument = (index) => {
    const doc    = caseData?.documents?.[index];
    const source = (doc?.source || '').toLowerCase();
    const url    = doc?.url || '';

    console.log('📄 Opening doc [' + index + ']:', doc);
    console.log('📌 source:', source, '| url:', url);

    

     // const firstHalf = url.split('.')[0];
     const kind = classifyDocUrl(url);


      // USPTO domain — check if it's a direct file or a search/app page
      if (kind === 'uspto') {
        
        // Direct USPTO file (pdfpiw, etc.) → modal
        setDocModalIndex(index);
        return;
      }

      // Local document stored on your server → modal
      if (kind === 'local') {
        setDocModalIndex(index);
        return;
      }

      // Everything else → new tab
      window.open(url, '_blank', 'noopener,noreferrer');
   
  };
  // 1. Loading state
  if (pageLoading) {
    return (
      <div className="dash-shell">
        <DashboardSidebar activeItem={activeItem} onItemClick={setActiveItem} isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <main className="dash-main">
          <div className="flex min-h-[70vh] items-center justify-center">
            <div className="text-center">
              <div className="size-9 border-3 border-line border-t-3 border-t-navy rounded-full animate-spin mx-auto mt-0 mb-3" />
              <p className="text-sm text-soft">Loading case details...</p>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // 2. Error state (timeout, server error, etc.)
  if (pageError) { 
      const isTimeout = pageError.toLowerCase().includes('timed out');
      
      return (
        <div className="dash-shell">
          <DashboardSidebar activeItem={activeItem} onItemClick={setActiveItem} isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
          <main className="dash-main">
            <div className="flex min-h-[70vh] items-center justify-center flex-col gap-4 py-0 px-5 text-center">
              
              {/* Icon */}
              <div className="text-danger">
                {isTimeout ? <Clock size={36} strokeWidth={1.5} /> : <AlertTriangle size={36} strokeWidth={1.5} />}
              </div>

              {/* Title */}
              <h2 className="text-xl font-semibold text-ink m-0">
                {isTimeout ? 'Server is taking too long' : 'Failed to load case'}
              </h2>

              {/* Message */}
              <p className="text-soft text-sm m-0 max-w-90">
                {isTimeout
                  ? 'The server may be waking up from sleep. Please wait a moment and try again.'
                  : pageError}
              </p>

              {/* Buttons */}
              <div className="flex gap-2.5 flex-wrap justify-center">
                <button
                  className="btn-new"
                  onClick={() => {
                    setPageError(null);      // ← clear error first
                    fetchCaseDetails();      // ← then retry
                  }}
                >
                  ↺ Retry
                </button>
                <button
                  className="btn-export"
                  onClick={() => navigate('/dashboard')}
                >
                  Go to Dashboard
                </button>
              </div>

            </div>
          </main>
        </div>
      );
    }


  // 3. ← No patent data (no caseId or no caseData)
    //if (pageError && !projectData.title) {
    // To show error even if we have no project data:
    if (!caseId && !projectData.title) {
      return (
        <div className="dash-shell">
          <DashboardSidebar activeItem={activeItem} onItemClick={setActiveItem} isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
          <main className="dash-main">
            <div className="flex min-h-[70vh] items-center justify-center flex-col gap-4 py-0 px-5 text-center">
              <h2 className="text-xl font-semibold text-ink">No Patent Data Found</h2>
              <p className="text-soft text-sm">Please select a patent from the dashboard.</p>
              <button className="btn-new" onClick={() => navigate('/dashboard')}>Go to Dashboard</button>
            </div>
          </main>
        </div>
      );
    }

  // 4. Normal page render
  return (
    <div className="dash-shell">
      <DashboardSidebar
        activeItem={activeItem}
        onItemClick={setActiveItem}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        caseTab={detailTab}
        onCaseTab={setDetailTab}
        caseMatches={matchesCount}
      />

      <main className="dash-main">

        {/* ── Top Nav ── */}
        <header className="topnav">
          <div className="tn-left">
            <button className="tn-hamburger" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="3" y1="12" x2="21" y2="12"/>
                <line x1="3" y1="6"  x2="21" y2="6"/>
                <line x1="3" y1="18" x2="21" y2="18"/>
              </svg>
            </button>
            <span className="tn-title">Patent Gap AI</span>
            <div className="tn-sep pd-tn-sep" />
            <button className="tn-btn pd-back" aria-label="Back" onClick={() => navigate(-1)}>
              <ArrowLeft size={15} />
              <span>Back</span>
            </button>
            <span className="tn-sub pd-tn-sub">Patent Detail</span>
          </div>

          <div className="tn-right">
            <NotificationBell
              patents={mappedPatentsForBell}
              onPatentClick={(patent) =>
                navigate(`/patent-detail?id=${patent.id}`)
              }
            />
            <div className="tn-vsep" />
            <Link to="/dashboard" className="tn-btn">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                <polyline points="9 22 9 12 15 12 15 22"/>
              </svg>
              <span className="pd-tn-label">Dashboard</span>
            </Link>
            <button className="tn-btn" aria-label="Log out" onClick={() => logout()}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                <polyline points="16 17 21 12 16 7"/>
                <line x1="21" y1="12" x2="9" y2="12"/>
              </svg>
              <span className="pd-tn-label">Log out</span>
            </button>
          </div>
        </header>

        {/* ── Content ── */}
        <div className="dash-content">

          {/* ── Page header: number, actions, title and key facts in one banner ── */}
          <section className="dash-hero pd-hero">
          <div className="pd-hero-top">
            <p className="page-sub">{patentNumber}</p>
            <div className="hd-actions pd-hd-actions">
              <button className="btn-export" onClick={exportCase}>
                <Download size={14} />
                <span className="pd-btn-label">Export</span>
              </button>


              {iaIsInFlight && (
                <span className="pd-running" role="status">
                  <span className="pf-spin" aria-hidden="true" />
                  <span className="pd-btn-label">Analysis running</span>
                </span>
              )}
              {!iaIsInFlight && (
            <button
              className={`btn-new ${analysisLoading ? 'opacity-70' : 'opacity-100'}`}
              onClick={beginSimilarityAnalysis}
              disabled={analysisLoading}
            >
              {analysisLoading ? (
                <>
                  <RefreshCw size={14} className="animate-spin" />
                  <span className="pd-btn-label">
                    {analysisStatus === 'claims' ? 'Isolating…' : 'Matching…'}
                  </span>
                </>
              ) : (
                <>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                              </svg>
                  <span className="pd-btn-label">Run analysis</span>
                </>
              )}
            </button>
          )}



            </div>
          </div>
          <h1 className="page-title">
            <EditableTitleRow
              caseId={caseId}
              initialValue={displayTitle}
              field="alias"
              onSave={(newAlias) => setCaseData(prev => ({ ...prev, alias: newAlias }))}
            />
          </h1>

          {/* ── Key facts ── */}
          <dl className="pd-facts">
            <div><dt>Status</dt><dd>{status || 'Patented'}</dd><span>Source: {formatStatus(source)}</span></div>
            <div><dt>Filed</dt><dd>{String(filedDate).split(' at ')[0]}</dd><span>Last updated {updatedAt}</span></div>
            <div><dt>Claims</dt><dd>{displayClaims.length}</dd><span>Under analysis</span></div>
            <div>
              <dt>Matches</dt><dd>{matchesCount}</dd>
              <span>
                {potentialMatches.filter(m => m.type === 'product').length} products,{' '}
                {potentialMatches.filter(m => m.type === 'patent').length} patents
              </span>
            </div>
          </dl>
          </section>

          {/* ── Processing progress ── */}
          {isProcessing && caseData?.progress !== undefined && (
            <div className="pd-panel mt-5">
              <div className="flex justify-between mb-2">
                <span className="text-xs text-soft">Analysis Progress</span>
                <span className="font-serif text-lg font-semibold text-ink">{caseData.progress}%</span>
              </div>
              <div className="prog-track h-1.5">
                <div className="prog-fill green transition-[width] duration-500" style={{ width: `${caseData.progress}%` }} />
              </div>
            </div>
          )}

          {/* ── Tabs ── */}
          <div className="pill-tabs pd-tabs" role="tablist" aria-label="Patent sections">
            {DETAIL_TABS.map(tab => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={detailTab === tab.id}
                className={`pill-tab${detailTab === tab.id ? ' active' : ''}`}
                onClick={() => setDetailTab(tab.id)}
              >
                {tab.label}
                {tab.id === 'claims' && displayClaims.length > 0 && <span className="pill-count">{displayClaims.length}</span>}
                {tab.id === 'matches' && matchesCount > 0 && <span className="pill-count">{matchesCount}</span>}
                {tab.id === 'documents' && documentsCount > 0 && <span className="pill-count">{documentsCount}</span>}
              </button>
            ))}
          </div>

          {/* ════════ Overview ════════ */}
          <div className={detailTab === 'overview' ? '' : 'hidden'}>
          <div className="pd-two-col">
            <div className="pd-stack">
              {/* Case Information stays first in the code because the description box measures it.
                  On screen the description comes first (order-1 / order-3). On small screens the
                  highest matches sit between the two, and on phones they come first (see .pd-top). */}
              <div ref={caseInfoColRef} data-pd-case-info-col="" className="order-3">
                <SectionCard title="Case information">
              <InfoRow icon={FileText} label="Original Title" value={title} />
              {caseData?.alias?.trim() && (
                <InfoRow icon={Tag} label="Alias" value={caseData.alias} />
              )}
              <InfoRow icon={Calendar} label="Created"      value={formatDate(caseData?.created_date || caseData?.createdAt) || updatedAt} />
              <InfoRow icon={FileText} label="Filed"        value={filedDate} />
              
              <InfoRow icon={Clock} label="Last Updated" value={updatedAt} tooltip="The last time this case's data was analysed or updated." />
              {/*<InfoRow icon={User}     label="Inventors"    value={inventors} />*/}
              <EditableInventorsRow
                    caseId={caseId}
                    initialValue={
                      Array.isArray(caseData?.inventors)
                        ? caseData.inventors.join(', ')
                        : caseData?.inventors || ''
                    }
                    onSave={(newInventors) =>
                      setCaseData(prev => ({ ...prev, inventors: newInventors }))
                    }
                  />
              {/*<InfoRow icon={Tag}      label="Keywords"     value={keywords} />*/}
             
              <EditableKeywordsRow
                caseId={caseId}
                icon={Tag}
                label="Keywords"
                tooltip="Used to search for and identify potential infringements of this patent."
                initialValue={caseData?.keywords ?? projectData.keywords ?? []}
                onSave={(newKeywords) => setCaseData(prev => ({ ...prev, keywords: newKeywords }))}
              />
              
              <InfoRow icon={Tag} label="Source" value={formatStatus(source)} />
              
              </SectionCard>
              </div>
              {/* Context & Description — editable; clamps to Case Information height when longer */}
              <div data-pd-context-col="" className="order-1">
                <SectionCard title="Context and description">
              <ContextEditor
                caseId={caseId}
                initialValue={description}
                matchToRef={caseInfoColRef}
                onSave={(newDesc) => setCaseData(prev => ({ ...prev, context: newDesc }))}
              />

              {(caseData?.companies?.length > 0 || caseData?.countries?.length > 0 || caseData?.terms?.length > 0) && (
                <div className="mt-4 pt-4 border-t border-t-line">
                  <div className="text-xs text-soft mb-2.5">Search Strategy</div>
                  {caseData.companies?.length > 0 && (
                    <div className="mb-2">
                      <div className="text-xs text-soft mb-1.25">Target Companies</div>
                      <div className="flex flex-wrap gap-1.25">
                        {caseData.companies.map((c, i) => <span key={i} className="pcard-num m-0">{c}</span>)}
                      </div>
                    </div>
                  )}
                  {caseData.terms?.length > 0 && (
                    <div>
                      <div className="text-xs text-soft mb-1.25">Search Terms</div>
                      <div className="flex flex-wrap gap-1.25">
                        {caseData.terms.map((t, i) => <span key={i} className="pcard-num m-0">{t}</span>)}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </SectionCard>
              </div>
            </div>
            <div className="pd-stack">
              {/* ── Highest matches: a short view of the Potential matches tab ── */}
              <TopMatches
                matches={potentialMatches}
                onSelect={setSelectedMatch}
                onViewAll={() => setDetailTab('matches')}
              />

              {/* ── Related IDs ── */}
              <SectionCard
              title="Related IDs"
              eyebrow="Patent family"
              tooltip="Other identifiers associated with this patent family, such as application, publication, or priority numbers."
            >
                {caseData?.other_ids?.filter(item =>
                  Array.isArray(item.value) ? item.value.length > 0 : Boolean(item.value)
                ).length > 0 ? (
                  <div className="flex flex-col">
                    {caseData.other_ids
                      .filter(item =>
                        Array.isArray(item.value) ? item.value.length > 0 : Boolean(item.value)
                      )
                      .map((item, i) => {
                       /* const values = Array.isArray(item.value)
                          ? item.value
                          : item.value
                          ? [item.value]
                          : [];*/

                          const values = Array.isArray(item.value)
                            ? item.value.map(v => typeof v === 'object' ? JSON.stringify(v) : v)
                            : item.value && typeof item.value === 'object'
                            ? Object.values(item.value).flat().map(v => String(v))
                            : item.value
                            ? [String(item.value)]
                            : [];

                        return (
                          <div
                            key={i}
                            className="grid grid-cols-[150px_minmax(0,1fr)] gap-x-4 gap-y-1 py-2.25 max-sm:grid-cols-1"
                          >
                            {/* Label */}
                            <span className="text-soft">
                              {item.title || '—'}
                            </span>

                            {/* Values — pill per entry */}
                            <div className="flex flex-wrap gap-1.25">
                              {values.map((v, vi) => (
                                <span key={vi} className="pcard-num break-all">
                                  {v}
                                </span>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                ) : (
                  <p className="text-sm text-soft m-0 italic">
                    No related IDs available.
                  </p>
                )}
              </SectionCard>

              {/* ── Search Limitations ── */}
              <SectionCard
              title="Search limitations"
              eyebrow="User defined"
              tooltip="Constraints that narrow the infringement search for products, such as companies or urls."
            >
              <SearchLimitationEditor
                caseId={caseId}
                initialData={caseData?.searchLimitations}
                onSave={(data) =>
                  setCaseData(prev => ({
                    ...prev,
                    searchLimitations: data,
                  }))
                }
              />
            </SectionCard>
            </div>
          </div>
          </div>

          {/* ════════ Documents ════════ */}
          <div className={detailTab === 'documents' ? 'pd-pane' : 'hidden'}>
          {/* ── Documents ── */}
          <>
            <div className="sec-hd">
              <div className="sec-title">Documents</div>
              <div className="sec-hd-right">
                <span className="text-xs text-soft">
                  {documentsCount} doc{documentsCount !== 1 ? 's' : ''}
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  onChange={handleAddDocument}
                />
                <button
                  className="btn-new btn-sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingDoc}
                >
                  {uploadingDoc ? (
                    <><RefreshCw size={12} className="animate-spin" /> Uploading…</>
                  ) : (
                    <><svg width="12" height="12" viewBox="0 0 24 24" fill="none"
                      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                    </svg> Add Document</>
                  )}
                </button>
              </div>
            </div>
            <div className="pd-docs-grid">
              {caseData?.documents?.length > 0
                ? caseData.documents.map((doc, i) => {
                    // ── Thumbnail visuals are 100% unchanged ──────────────── //
                    const url            = doc.url || '';
                    console.log('📄 Processing doc url:', url);
                    //const ext            = url.split('.').pop();
                    //const ext   = url.split('/').pop().split('.').pop(); // ← use split('/').pop() not split('.')
                    const src            = doc.source || '';
                    console.log('📄 doc.source raw value:', JSON.stringify(doc.source));
                    console.log('📄 full doc object:', doc);
                    //const bgImg          = src === 'uspto' ? 'uspto.jpg' : 'uspto.jpg';
                    // ── Safe ext extraction ──────────────────────────────
                    const rawExt = url.split('/').pop().split('.').pop();
                    // Only use it if it looks like a real extension (≤5 chars, no spaces/?)
                    const ext = rawExt && rawExt.length <= 5 && !/[?&\s]/.test(rawExt)
                      ? rawExt
                      : 'pdf'; // ← fallback

                    const srcLower = src.toLowerCase();
                    const bgImg = 
                      srcLower.includes('uspto')          ? 'uspto.jpg'        :
                      srcLower.includes('espacenet')      ? 'espacenet.png'    :
                      srcLower.includes('google patents')  ? 'googlepatents.png'       :
                      srcLower.includes('global dossier') ? 'espacenet.png':
                      srcLower.includes('local')        ? 'local.png'      :
                      srcLower.includes('freepatents')        ? 'freepatentsonline.png'      :
                      'default.png';
                    return (
                      <div key={i} onClick={() => openDocument(i)} className="pd-doc pd-doc--open">
                        <img src={`/images/${bgImg}`} alt={src} className="pd-doc-img" />
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold wrap-anywhere">{src || `doc ${i + 1}`}</div>
                          <div className="text-xs text-soft">Document {i + 1}, .{ext} file</div>
                        </div>
                        <span className="link-gold">Open</span>
                      </div>
                    );
                  })
                : documentsCount > 0
                  ? Array.from({ length: documentsCount }, (_, i) => (
                    <div key={i} className="pd-doc">
                      <FileText size={24} color="var(--color-navy)" strokeWidth={1.5} />
                      <span className="font-semibold">{i + 1}.xml</span>
                    </div>
                  ))
                  : <p className="text-sm text-soft italic">
                    No documents uploaded yet.
                  </p>
              }
            </div>
          </>
          </div>

          {/* ── Claims — only shown when real claims exist from the API ── 
          {displayClaims.length > 0 && (
           <SectionCard title="Claims for Analysis" eyebrow="Patent Claims" icon={FileText}>
            <ClaimsEditor
              caseId={caseId}
              initialClaims={displayClaims}
              onSave={(newClaims) => setCaseData(prev => ({ ...prev, claims: newClaims }))}
            />
          </SectionCard>
          )*/}

          {/* ── Claims — only shown when real claims exist from the API ── */}
{/* ════════ Claims ════════ */}
<div className={detailTab === 'claims' ? 'pd-pane' : 'hidden'}>
{displayClaims.length === 0 && <div className="empty-state">No claims available for this patent yet.</div>}
{displayClaims.length > 0 && (
  <div>
    <div className="sec-hd">
      <div className="sec-hd-left">
        <div className="sec-title">Claims for analysis</div>
      </div>

      <div className="sec-hd-right">
        <span className="text-xs text-soft">
          {displayClaims.length} claim{displayClaims.length !== 1 ? 's' : ''}
        </span>

        <button
          onClick={() => setClaimsExpanded(prev => !prev)}
          className="btn-export btn-sm"
        >
          <svg
            width="12" height="12" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2.5"
            strokeLinecap="round" strokeLinejoin="round"
            className={`transition-transform ${claimsExpanded ? 'rotate-180' : 'rotate-0'}`}
          >
            <polyline points="6 9 12 15 18 9"/>
          </svg>
          {claimsExpanded ? 'Collapse' : 'View claims'}
        </button>
      </div>
    </div>

    {claimsExpanded && (
      <div>
        <ClaimsEditor
          caseId={caseId}
          initialClaims={rawClaims}
          onSave={(newClaims) => setCaseData(prev => ({ ...prev, claims: newClaims }))}
        />
      </div>
    )}
  </div>
)}
</div>

          {/* ── Claims Chart — only shown when chart data exists ── */}
          {/*Object.keys(claimsChart).length > 0 && (
            console.log('📊 Rendering Claims Chart with data:', claimsChart) ||
            <SectionCard title="Claims Chart" eyebrow="Analysis" icon={FileText}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {Object.entries(claimsChart).map(([key, items]) => (
                  <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontFamily: "'Inconsolata', monospace", fontSize: 11, fontWeight: 600, color: 'var(--ink2)', minWidth: 64 }}>Claim {key}</span>
                    {(items || []).map((item, idx) => (
                      <div key={idx} style={{ border: `1.5px solid ${selectMainColor(item.similarity_score)}`, borderRadius: 5, padding: '2px 8px', color: selectMainColor(item.similarity_score), fontFamily: "'Inconsolata', monospace", fontSize: 11, fontWeight: 600 }}>
                        {item.entry_id}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </SectionCard>
          )*/}

          
          {/* ── Claims Coverage Matrix ──
              Chart scoring runs after page paint; show a section spinner meanwhile. */}
          {/* ════════ Claim matrix ════════ */}
          <div className={detailTab === 'matrix' ? 'pd-pane' : 'hidden'}>
          {!(displayClaims.length > 0 && potentialMatches.length > 0) && (
            <div className="empty-state">The claim matrix appears here once the patent has claims and potential matches.</div>
          )}
          {displayClaims.length > 0 && potentialMatches.length > 0 && chartLoading && (
            <div className="w-full min-w-0">
              <div className="sec-title mb-4">Claims coverage matrix</div>
              <div className="text-center py-10 px-6">
                <div className="size-9 border-3 border-line border-t-3 border-t-navy rounded-full animate-spin mx-auto mt-0 mb-3" />
                <p className="text-sm text-soft mb-1">
                  Building claim matrix…
                </p>
                <p className="text-xs text-soft m-0">
                  Scoring claim overlap
                </p>
              </div>
            </div>
          )}
          {displayClaims.length > 0 && potentialMatches.length > 0 && !chartLoading && (
          <ClaimsMatrix
            displayClaims={displayClaims}
            potentialMatches={potentialMatches}
            rawClaimsObj={rawClaims}
            rawInfringements={realMatches}
            featureMatrix={caseData?.feature_matrix}
          />
        )}
          </div>

{/* ════════ Potential matches ════════ */}
<div className={detailTab === 'matches' ? 'pd-pane' : 'hidden'}>
  <div className="sec-hd">
    <div className="sec-hd-left">
      <div className="sec-title">Potential matches</div>
    </div>

    <div className="sec-hd-right">
      {!iaIsInFlight && (
        <button className="btn-refresh" onClick={beginSimilarityAnalysis} title="Re-run analysis">
          <RefreshCw size={13} className={analysisLoading ? 'animate-spin' : 'animate-none'} />
        </button>
      )}

      <span className="text-xs text-soft">
        {matchesCount} match{matchesCount !== 1 ? 'es' : ''}
      </span>
      {/* ← NEW: Source Info link */}
      {potentialMatches.length > 0 && (
        <button
          onClick={() => setSourceInfoOpen(true)}
          className="link-gold inline-flex items-center gap-1.5"
        >
          <Info size={13} />
          Source info
        </button>
      )}

      <button
        onClick={() => setMatchesExpanded(prev => !prev)}
        className="btn-export btn-sm"
      >
        <svg
          width="12" height="12" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="2.5"
          strokeLinecap="round" strokeLinejoin="round"
          className={`transition-transform ${matchesExpanded ? 'rotate-180' : 'rotate-0'}`}
        >
          <polyline points="6 9 12 15 18 9"/>
        </svg>
        {matchesExpanded ? 'Collapse' : 'Show matches'}
      </button>
    </div>
  </div>

    
      {/* ── Infringement Sources ── */}
{(() => {
  // Only look at infringements matching the CURRENTLY SELECTED tab
  const relevantInfringements = (caseData?.infringements || []).filter(inf =>
    matchTypeFilter === 'product'
      ? Boolean(inf.product_id)
      : Boolean(inf.case_id || inf.entry_id || inf.patent)
  );

  const sources = relevantInfringements
    .map(inf => inf.source)
    .filter(Boolean);

  const uniqueSources = [...new Set(sources)].filter(Boolean);
  if (!uniqueSources.length) return null;

  return (
    <div className="flex items-center flex-wrap gap-1.5 mb-2.5 pl-0.5">
      <span className="text-xs text-soft shrink-0 mr-1">
        {matchTypeFilter === 'product' ? 'Product infringement sources' : 'Patent infringement sources'}
      </span>
      {uniqueSources.map((src, i) => (
        <span key={i} className="pcard-num m-0">{src}</span>
      ))}
    </div>
  );
})()}
  {/* ── Filter tabs ── */}
  {matchesExpanded && (

    <>
    <div className="mb-4 flex flex-wrap items-center gap-3">
      <span className="text-xs text-soft">
        Sort by
      </span>
      <select
        value={sortBy}
        onChange={(e) => setSortBy(e.target.value)}
        className="h-9.5 rounded-full bg-press px-4 text-xs font-semibold"
      >
        <option value="score">Similarity score</option>
        <option value="updated">Last updated</option>
      </select>
    </div>
        
    <div className="pill-tabs -mx-2 mb-4">
      {[
        { key: 'product', label: 'Products', count: potentialMatches.filter(m => m.type === 'product').length },
        { key: 'patent',  label: 'Patents',  count: potentialMatches.filter(m => m.type === 'patent').length  },
      ].map(tab => (
        <button
          key={tab.key}
          onClick={() => setMatchTypeFilter(tab.key)}
          className={`pill-tab${matchTypeFilter === tab.key ? ' active' : ''}`}
        >
          {tab.label}
          <span className="pill-count">{tab.count}</span>
        </button>
      ))}
    </div>
    </>
  )}


  {/* ── Collapsible content ── */}
  {matchesExpanded && (
    <>

      {/* ── Dual-pipeline analysis status (replaces CASE 1, 1b, 2) ── */}
      {(analysisLoading || iaIsInFlight || iaIsFailed || iaIsCompleted) && (
        <InfringementAnalysisStatus
          overallStatus={infringementAnalysisStatus}
          patentFlags={patentStatusFlags}
          productFlags={productStatusFlags}
          patentTimeTaken={patentTimeTaken}
          productTimeTaken={productTimeTaken}
          lastAnalysisDate={lastAnalysisDate}
          progressMsg={iaProgressMsg}
          presentClaimTypes={presentClaimTypes}
          isFlatClaimsArray={isFlatClaimsArray}
          onRetry={beginSimilarityAnalysis}
          formatDate={formatDate}
        />
      )}
      {/* CASE 1: user clicked Run Analysis 
      {analysisLoading && (
        <div className="pd-card-body" style={{ textAlign: 'center', padding: '40px 24px', marginBottom: 16 }}>
          <div style={{ width: 36, height: 36, border: '3px solid var(--rule2)', borderTop: '3px solid var(--accent)', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 12px' }} />
          <p style={{ fontSize: 13, color: 'var(--ink3)', margin: '0 0 4px' }}>
            {analysisStatus === 'claims' ? 'Isolating Claims…' : 'Finding Infringements…'}
          </p>
        </div>
      )}*/}

      {/* CASE 1b: analysis failed on backend 
      {!analysisLoading && iaIsFailed && (
          <div className="pd-card-body" style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              gap: 16, flexWrap: 'wrap', marginBottom: 16,
              borderColor: 'rgba(178,34,34,0.25)',
            }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 20 }}>⚠️</span>
            <div>
              <p style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink)', margin: '0 0 3px' }}>
                Analysis failed
              </p>
              <p style={{
                  fontFamily: "'Inconsolata', monospace",
                  fontSize: 11, color: 'var(--ink3)', margin: 0,
                  textTransform: 'uppercase', letterSpacing: '0.08em',
                }}>
                {infringementAnalysisStatus}
              </p>
            </div>
          </div>
          <button className="btn-new" onClick={beginSimilarityAnalysis}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            Retry Analysis
          </button>
        </div>
      )}*/}

      {/* CASE 2: analysis in-flight on backend 
      {!analysisLoading && iaIsInFlight  && (
        <div className="pd-card-body" style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '24px', marginBottom: 16 }}>
          <div style={{
            width: 32, height: 32, flexShrink: 0,
            border: '3px solid var(--rule2)',
            borderTop: '3px solid var(--amber, #b45309)',
            borderRadius: '50%', animation: 'spin 1.2s linear infinite',
          }} />
          <div>
            <p style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink)', margin: '0 0 3px' }}>
              {iaProgressMsg.title}
            </p>
            <p style={{
              fontFamily: "'Inconsolata', monospace",
              fontSize: 11, color: 'var(--ink3)', margin: 0,
              letterSpacing: '0.04em',
            }}>
              {iaProgressMsg.detail}<br />
              This analysis can take a while. We will notify you once the results are ready.
            </p>
          </div>
          <span style={{
            marginLeft: 'auto', flexShrink: 0,
            display: 'inline-flex', alignItems: 'center', gap: 6,
            fontFamily: "'Inconsolata', monospace",
            fontSize: 10, fontWeight: 600,
            textTransform: 'uppercase', letterSpacing: '0.10em',
            padding: '4px 10px', borderRadius: 5,
            background: 'var(--amber-soft, rgba(251,191,36,0.12))',
            color: 'var(--amber, #b45309)',
          }}>
            <span style={{
              width: 6, height: 6, borderRadius: '50%',
              background: 'var(--amber, #b45309)',
              animation: 'ia-pulse 1.4s ease-in-out infinite',
            }} />
            Processing
          </span>
        </div>
      )}*/}

      {/* CASE 3: no matches for this filter tab */}
      {!analysisLoading && !iaIsInFlight && !iaIsFailed && filteredMatches.length === 0 && (
        <div className="empty-state pd-no-matches">
          <div>
            <p className="text-sm text-body m-0">
              {potentialMatches.length > 0
                ? `No ${matchTypeFilter} matches found. Try the other tab.`
                : 'No potential infringement matches found.'}
            </p>
          </div>
          {potentialMatches.length === 0 && (
            <button className="btn-new" onClick={beginSimilarityAnalysis}>Start analysis</button>
          )}
        </div>
      )}

      {/* CASE 4: show filtered matches */}
      {filteredMatches.length > 0 && (
        <div className="cards-grid">
          <div className="list-head list-cols-match" aria-hidden="true">
            <span>Name</span><span>Type</span><span>Similarity</span><span>Overlap score</span><span>Updated</span><span>Review now</span>
          </div>
          {filteredMatches.map((match, index) => (
            <MatchCard
              key={index}
              match={match}
              updatedAt={updatedAt}
              caseId={caseId}
              onSelect={setSelectedMatch}
              onExclude={(excludedId) => {
                const updatedInfringements = (caseData?.infringements || []).filter(
                  inf => (inf.product_id || inf.entry_id || inf.patent || inf.case_id) !== excludedId
                );
                const updatedExcludedIds = [...(caseData?.excluded_case_ids || []), excludedId];
                const updatedExcludedTitles = [
                  ...(caseData?.excluded_titles || []),
                  caseData?.infringements?.find(
                    inf => (inf.product_id || inf.entry_id || inf.patent || inf.case_id) === excludedId
                  )?.entry_title || ''
                ];
                patentApi.updateCase(caseId, {
                  infringements: updatedInfringements,
                  excluded_case_ids: [excludedId],
                  excluded_titles: [
                    caseData?.infringements?.find(
                      inf => (inf.product_id || inf.entry_id || inf.patent || inf.case_id) === excludedId
                    )?.entry_title || ''
                  ],
                });
                setCaseData(prev => ({
                  ...prev,
                  infringements: updatedInfringements,
                  excluded_case_ids: updatedExcludedIds,
                  excluded_titles: updatedExcludedTitles,
                }));
              }}
            />
          ))}
        </div>
      )}

      <div className="pd-action-btns">
        <button className="btn-export" onClick={exportCase}>
          <Download size={14} /> Export case
        </button>
        <button
          className="btn-export text-danger hover:bg-danger-tint"
          onClick={deleteCase}
        >
          <Trash2 size={14} /> Delete case
        </button>
      </div>
    </>
  )}
</div>

        </div>
      </main>

      {/* ── Source Info modal ── */}
      {sourceInfoOpen && (
        <SourceInfoModal
          matches={potentialMatches}
          onClose={() => setSourceInfoOpen(false)}
        />
      )}

            {exportOpen && (
        <ExportKindModal
          kind={exportKind}
          onKindChange={setExportKind}
          counts={{
            product: potentialMatches.filter(m => m.type === 'product').length,
            patent:  potentialMatches.filter(m => m.type === 'patent').length,
          }}
          exporting={exporting}
          error={exportError}
          onExport={handleExportConfirm}
          onClose={() => setExportOpen(false)}
        />
      )}

      {/* ── Infringement match modal (unchanged) ── */}
      {selectedMatch && (
        <InfringementModal
          match={selectedMatch}
          patentTitle={title}
          patentNumber={patentNumber}
          caseId={caseId}
          infringementId={selectedMatch._entryId || null}
          onClose={() => setSelectedMatch(null)}
        />
      )}

      {/* ── Document modal — mounts when a thumbnail is clicked ── */}
      {docModalIndex !== null 
        && caseData?.documents?.[docModalIndex] !== undefined
        && (
        <DocumentModal
          doc={caseData.documents[docModalIndex]}
          index={docModalIndex}
          total={caseData.documents.length}
          onClose={() => setDocModalIndex(null)}
          onNext={() => setDocModalIndex(i => Math.min(i + 1, caseData.documents.length - 1))}
          onPrev={() => setDocModalIndex(i => Math.max(i - 1, 0))}
          fetchBlob={async (doc) => {
              const url  = doc?.url || '';
              const kind = classifyDocUrl(url);

              if (kind === 'uspto') {
                try {
                  return await patentApi.proxyDocument(url);
                } catch (err) {
                  throw new Error(
                    err?.message?.includes('HTML page')
                      ? 'This document link points to a USPTO search page, not a direct file. Open it in a new tab instead.'
                      : `Could not load USPTO document: ${err?.message || 'Unknown error'}`
                  );
                }
              }

              if (kind === 'local') {
                return await patentApi.getDocumentStream(`/${url}`);
              }

              throw new Error(`Unsupported document source for URL: ${url}`);
            }}
        />
      )}

    </div>
  );
};

export default PatentDetailPage;
