import { RefreshCw, Clock, CheckCircle2, XCircle, FileText, ShoppingCart } from 'lucide-react';
import { isAnalysisInFlight } from '../../utils/infringementAnalysisStatus';
// ─────────────────────────────────────────────────────────────
// Pipeline stage order. Per spec: Asserted → Independent → Core → Pivotal.
// "generic_claims_*" flags also exist in the data but weren't named in the
// requested flow — included here as an optional leading stage since it's
// listed first in the flags object. Remove from STAGE_ORDER if it should
// not be part of the displayed pipeline.
// ─────────────────────────────────────────────────────────────
const STAGE_ORDER = [
  { key: 'generic',     label: 'Generic Claims' },
  { key: 'asserted',    label: 'Asserted Claims' },
  { key: 'independent', label: 'Independent Claims' },
  { key: 'core',        label: 'Core Claims' },
  { key: 'pivotal',     label: 'Pivotal Claims' },
];

const flagKey = (stageKey, kind) => `${stageKey}_claims_${kind}_analysis`; // kind: 'patent' | 'product'

/**
 * Given a flags object like:
 * { asserted_claims_patent_analysis: "Started", independent_claims_patent_analysis: "Completed", ... }
 * determine the current stage (first non-Completed stage in pipeline order,
 * respecting that a stage won't run if an earlier one Errored), and overall
 * state for that pipeline.
 */
const deriveStageState = (flags, kind, presentClaimTypes, isFlatClaimsArray) => {
  if (!flags || typeof flags !== 'object') {
    return { state: 'unknown', currentStage: null, stages: [] };
  }

  const stages = STAGE_ORDER
    .filter(({ key }) => {
      // Must exist in flags
      if (!(flagKey(key, kind) in flags)) return false;

      // ── Flat array claims → only the generic stage is ever run ──
      if (isFlatClaimsArray) {
        return key === 'generic';
      }

      // If we have claim type info, the stage key must match a present claim type
      if (presentClaimTypes && presentClaimTypes.length > 0) {
        return presentClaimTypes.includes(key); // e.g. 'asserted', 'pivotal', 'core', 'independent', 'generic'
      }
      return true;
    })
    .map(({ key, label }) => ({
      key, label, status: flags[flagKey(key, kind)] || null,
    }));

  
  // Find first stage that errored — pipeline halts there
  const erroredIdx = stages.findIndex(s => s.status === 'Error');
  if (erroredIdx !== -1) {
    return { state: 'error', currentStage: stages[erroredIdx], stages, erroredAt: stages[erroredIdx] };
  }

  // Find first stage that's "Started" (in progress)
  const inProgressIdx = stages.findIndex(s => s.status === 'Started');
  if (inProgressIdx !== -1) {
    return { state: 'in_progress', currentStage: stages[inProgressIdx], stages };
  }

  // If every defined stage (i.e. ones with a non-null status) is Completed
  const definedStages = stages.filter(s => s.status !== null);
  if (definedStages.length > 0 && definedStages.every(s => s.status === 'Completed')) {
    return { state: 'completed', currentStage: null, stages };
  }

  // No flags set at all yet
  if (definedStages.length === 0) {
    return { state: 'idle', currentStage: null, stages };
  }

  // Mixed/unexpected state — fall back to in_progress framing
  return { state: 'in_progress', currentStage: null, stages };
};

const StageDots = ({ stages, accentVar }) => (
  <div className="flex items-center gap-1.25 flex-wrap">
    {stages
    .filter(s => s.status !== null)
    .map((s, i) => {
      const isDone = s.status === 'Completed';
      const isError = s.status === 'Error';
      const isActive = s.status === 'Started';
      const isPending = !s.status;
      return (
        <span
          key={s.key}
          title={`${s.label}: ${s.status || 'Pending'}`}
          className={`inline-flex items-center gap-1 text-xs font-semibold py-0.5 px-1.5 rounded-lg ${isPending ? 'opacity-55' : 'opacity-100'}`} style={{ color: isError ? 'var(--color-danger)'
                 : isDone ? 'var(--color-navy)'
                 : isActive ? accentVar
                 : 'var(--color-soft)', background: isError ? 'var(--color-danger-tint)'
                      : isDone ? 'color-mix(in srgb, var(--color-navy) 10%, transparent)'
                      : isActive ? 'color-mix(in srgb, ' + accentVar + ' 14%, transparent)'
                      : 'var(--color-press)' }}
        >
          {isDone && <CheckCircle2 size={10} />}
          {isError && <XCircle size={10} />}
          {isActive && <RefreshCw size={10} className="animate-spin" />}
          {s.label}
        </span>
      );
    })}
  </div>
);

/**
 * One side of the dual loader — either Patent or Product.
 */
const AnalysisPipelinePanel = ({
  title,
  icon,
  flags,
  kind,            // 'patent' | 'product'
  timeTaken,       // e.g. "01h 10m 30s"
  accentVar = 'var(--color-navy)',
  presentClaimTypes,
  isFlatClaimsArray,
}) => {
  const { state, currentStage, stages, erroredAt } = deriveStageState(flags, kind, presentClaimTypes, isFlatClaimsArray);

  const headline =
    state === 'completed' ? `${title} analysis completed`
    : state === 'error'    ? `${title} analysis failed`
    : state === 'idle'     ? `${title} analysis not started`
    : currentStage          ? `Running ${currentStage.label} ${title} Analysis…`
    : `${title} analysis in progress…`;

  const headlineColor =
    state === 'error' ? 'var(--color-danger)'
    : state === 'completed' ? 'var(--color-ink)'
    : 'var(--color-ink)';

  return (
    <div className={`flex-1 min-w-65 rounded-panel px-5 py-4 ${state === 'error' ? 'bg-danger-tint' : 'bg-tint'}`}>
      <div className="flex items-start gap-3 mb-2.5">
        <div className={`size-8 shrink-0 rounded-xl flex items-center justify-center ${state === 'error' ? 'bg-danger-tint' : 'bg-press'}`}>
          {state === 'in_progress' ? (
            <RefreshCw size={15} color={accentVar} className="animate-spin" />
          ) : state === 'completed' ? (
            <CheckCircle2 size={16} color="var(--color-navy)" />
          ) : state === 'error' ? (
            <XCircle size={16} color="var(--color-danger)" />
          ) : (
            icon
          )}
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold mb-0.75" style={{ color: headlineColor }}>
            {headline}
          </p>
          {state === 'error' && erroredAt && (
            <p className="text-xs text-soft mb-1.5">
              Halted at {erroredAt.label} — later stages were not run
            </p>
          )}
          {timeTaken && (
            <p className="text-xs text-soft m-0 flex items-center gap-1.25">
              <Clock size={11} />
              Last run took {timeTaken}
            </p>
          )}
        </div>
      </div>

      {stages.some(s => s.status) && (
        <StageDots stages={stages} accentVar={accentVar} />
      )}
    </div>
  );
};

/**
 * Top-level analysis status block. Replaces the previous single
 * "Analysis in progress" / "Analysis failed" block in Potential Matches.
 *
 * Expected caseData fields (per spec):
 *  - infringement_analysis_status: "Started" | "Completed" | "Error"
 *  - patent_status_flags: { asserted_claims_patent_analysis, independent_claims_patent_analysis,
 *      core_claims_patent_analysis, pivotal_claims_patent_analysis, generic_claims_patent_analysis }
 *  - product_status_flags: { ...same shape with _product_analysis suffix }
 *  - product_analysis_time_taken / patent_analysis_time_taken: "01h 10m 30s"
 *  - last_infringement_analysis_date: ISO/date string
 */
const InfringementAnalysisStatus = ({
  overallStatus,           // caseData.infringement_analysis_status
  patentFlags,              // caseData.patent_status_flags
  productFlags,             // caseData.product_status_flags
  patentTimeTaken,          // caseData.patent_analysis_time_taken
  productTimeTaken,         // caseData.product_analysis_time_taken
  lastAnalysisDate,         // caseData.last_infringement_analysis_date
  progressMsg,
  presentClaimTypes,
  isFlatClaimsArray,
  onRetry,
  formatDate,               // optional formatter fn(dateString) => string
}) => {
  const overall = String(overallStatus || '').toLowerCase();
  const isFailed = overall === 'error';

  const isInFlight = isAnalysisInFlight(overallStatus);

  const formattedDate = lastAnalysisDate
    ? (formatDate ? formatDate(lastAnalysisDate) : new Date(lastAnalysisDate).toLocaleString())
    : null;

  return (
    <div className="pd-card-body mb-4">

       {isInFlight && progressMsg && (
        <div className="flex items-center gap-3 mb-3.5 pb-3.5 border-b border-b-line">
          <div className="size-7 shrink-0 border-2 border-line border-t-2 border-t-warn rounded-full animate-spin" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-ink mb-0.5">
              {progressMsg.title}
            </p>
            <p className="text-xs text-soft m-0">
              {progressMsg.detail}
            </p>
          </div>
          <span className="shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold py-1 px-2.5 rounded-lg bg-gold-tint text-warn">
            <span className="size-1.5 rounded-full bg-warn animate-pulse-dot" />
            Processing
          </span>
        </div>
      )}

      {/* ── Last-run summary strip ── */}
      {(formattedDate || patentTimeTaken || productTimeTaken) && (
        <div className="flex items-center flex-wrap gap-3.5 mb-3.5 pb-3.5 border-b border-b-line">
          {formattedDate && (
            <span className="text-xs text-soft flex items-center gap-1.5">
              <Clock size={12} />
              Last analysis: {formattedDate}
            </span>
          )}{/*
          {patentTimeTaken && (
            <span className="pcard-num" style={{ margin: 0 }}>
              Patent run · {patentTimeTaken}
            </span>
          )}
          {productTimeTaken && (
            <span className="pcard-num" style={{ margin: 0 }}>
              Product run · {productTimeTaken}
            </span>
          )}*/}
        </div>
      )}

      
      {/* ── Dual parallel pipelines — only show once real stage data exists ── */}
  {(Object.keys(patentFlags || {}).length > 0 || Object.keys(productFlags || {}).length > 0) && (
      <div className="flex gap-4 flex-wrap">
        <AnalysisPipelinePanel
          title="Patent"
          icon={<FileText size={16} color="var(--color-navy)" />}
          flags={patentFlags}
          kind="patent"
          timeTaken={patentTimeTaken}
          accentVar="var(--color-navy)"
          presentClaimTypes={presentClaimTypes}
          isFlatClaimsArray={isFlatClaimsArray}
        />
        <AnalysisPipelinePanel
          title="Product"
          icon={<ShoppingCart size={16} color="var(--color-navy)" />}
          flags={productFlags}
          kind="product"
          timeTaken={productTimeTaken}
          accentVar="var(--color-navy)"
          presentClaimTypes={presentClaimTypes}
          isFlatClaimsArray={isFlatClaimsArray}
        />
      </div>
  )}
      {/* ── Retry action when overall status errored ── */}
      {isFailed && onRetry && (
        <div className="flex items-center justify-end mt-3.5 pt-3.5 border-t border-t-line">
          <button className="btn-new" onClick={onRetry}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            Retry Analysis
          </button>
        </div>
      )}

    </div>
  );
};

export default InfringementAnalysisStatus;
