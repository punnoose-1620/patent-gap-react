import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MoreVertical, FolderInput, Folder } from 'lucide-react';
import {
  isAnalysisFailed,
  isAnalysisInFlight,
  isAnalysisCompleted,
  getAnalysisProgressMessage,
} from '../../utils/infringementAnalysisStatus';
import { UNSORTED_ID } from '../../hooks/useFolders';

const AnalysisStatusIcon = ({ status }) => {
  const progress = getAnalysisProgressMessage(status);

  if (isAnalysisInFlight(status)) {
    return (
      <span
        title={progress.detail}
        className="flex items-center justify-center size-5.5 shrink-0"
      >
        <span
          className="size-3.5 border-2 border-danger/20 border-t-2 border-t-danger rounded-full animate-spin"
        />
      </span>
    );
  }

  // Error icon
  if (isAnalysisFailed(status)) {
    return (
      <span
        title="Infringement analysis failed"
        className="flex items-center justify-center size-5.5 rounded-full bg-danger-tint shrink-0"
      >
        <svg
          width="11"
          height="11"
          viewBox="0 0 24 24"
          fill="none"
          stroke="var(--color-danger)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
          <line x1="12" y1="9" x2="12" y2="13"/>
          <line x1="12" y1="17" x2="12.01" y2="17"/>
        </svg>
      </span>
    );
  }

  return null;
};

const ProjectCard = ({
  id,
  title,
  alias,
  patentNumber,
  status,
  updatedAt,
  inventors,
  filedDate,
  keywords,
  description,
  matchesCount,
  documentsCount,
  progress = 0,
  infringementAnalysisStatus = 'unknown',
  riskLevel = 'low',
  hasUpdates,
  folders = [],
  currentFolderIds = [],
  onMoveToFolder,
}) => {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const displayTitle = alias?.trim() ? alias : title;

  useEffect(() => {
    const onDocClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  console.log('Risk level:', riskLevel);

  const handleCardClick = () => {
    navigate('/patent-detail', {
      state: {
        id, title, alias, patentNumber, status, updatedAt,
        inventors, filedDate, keywords, description,
        matchesCount, documentsCount, progress
      }
    });
  };

  const s = String(status || '').toLowerCase();
  const isExpired   = s === 'expired';
  const isAbandoned = s === 'abandoned';

  const badgeClass = isExpired ? 'expired' : isAbandoned ? 'abandoned' : 'patented';
  const badgeLabel = isExpired ? 'Expired' : isAbandoned ? 'Abandoned' : 'Patented';

  const pct        = Math.min(100, Math.max(0, progress || 0));

  // Display only: what the Similarity column shows
  const simLabel        = riskLevel === 'high' ? 'High similarity' : riskLevel === 'medium' ? 'Medium similarity' : '';
  const showScore       = pct > 50;
  const analysisRunning = isAnalysisInFlight(infringementAnalysisStatus);
  const analysisFailed  = isAnalysisFailed(infringementAnalysisStatus);
  // Display only: colour of the card's left edge
  const edgeTone = analysisRunning ? 'run'
    : analysisFailed ? 'fail'
    : (simLabel || showScore) ? (riskLevel || 'low')
    : 'none';

  return (
    <div onClick={handleCardClick} className={`list-row list-cols-patent edge-card edge-${edgeTone}`}>

      {/* Patent */}
      <div className="row-main min-w-0">
        <div className="row-num">{patentNumber}</div>
        <div className="row-name">{displayTitle}</div>
      </div>

      {/* Status */}
      <span className={`status-dot ${badgeClass}`}>
        <span className="pcard-dot" />
        {badgeLabel}
      </span>

      {/* Similarity. Same rules as before: the label shows for medium or high, the score above 50 */}
      <div className="row-sim">
        {(simLabel || showScore) && (
          <div className="sim-top">
            <span>{simLabel || 'Overlap score'}</span>
            {showScore && <b title="Overlap score">{pct}%</b>}
          </div>
        )}
        {showScore && (
          <div className="sim-track" aria-hidden="true">
            <div className={`sim-fill ${riskLevel}`} style={{ width: `${pct}%` }} />
            <i className="left-[70%]" />
            <i className="left-[90%]" />
          </div>
        )}
        {matchesCount > 0 && (
          <div className="row-sub">{matchesCount} match{matchesCount !== 1 ? 'es' : ''}</div>
        )}
        {analysisRunning && (
          <div className="sim-state">
            <span className="sim-state-label">
              <AnalysisStatusIcon status={infringementAnalysisStatus} />
              {getAnalysisProgressMessage(infringementAnalysisStatus).title}
            </span>
            <div className="sim-track overflow-hidden" aria-hidden="true"><div className="sim-run" /></div>
          </div>
        )}
        {analysisFailed && (
          <div className="sim-state">
            <span className="sim-state-label text-danger">
              <AnalysisStatusIcon status={infringementAnalysisStatus} />
              Analysis failed
            </span>
          </div>
        )}
        {!simLabel && !showScore && !(matchesCount > 0) && !analysisRunning && !analysisFailed && (
          <span className="text-soft">No findings yet</span>
        )}
      </div>

      {/* Last finding */}
      <div className="row-when">
        <div className="row-time">{updatedAt}</div>
        {hasUpdates && <span className="tag-new">New updates</span>}
      </div>

      {/* Actions */}
      <div className="row-acts">
        <div className="relative" ref={menuRef}>
          <button
            className="card-ext"
            aria-label="Move to folder"
            onClick={(e) => { e.stopPropagation(); setMenuOpen(v => !v); }}
          >
            <MoreVertical size={16} />
          </button>

          {menuOpen && (
            <div
              className="pcard-folder-menu"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="pcard-folder-menu-title">
                <FolderInput size={12} /> Move to folder
              </div>

              <button
                className={`pcard-folder-item${(!currentFolderIds.length) ? ' active' : ''}`}
                onClick={() => { onMoveToFolder?.(id, UNSORTED_ID, currentFolderIds); setMenuOpen(false); }}
              >
                <Folder size={13} /> Unsorted
              </button>

              {folders.length === 0 && (
                <div className="pcard-folder-empty">No folders yet</div>
              )}

              {folders.map((folder) => (
                <button
                  key={folder._id}
                  className={`pcard-folder-item${currentFolderIds.includes(folder._id) ? ' active' : ''}`}
                  onClick={() => { onMoveToFolder?.(id, folder._id, currentFolderIds); setMenuOpen(false); }}
                >
                  <Folder size={13} />
                  <span>{folder.folder_name || folder.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <button
          className={`btn-export row-review${riskLevel === 'high' ? ' high' : ''}`}
          aria-label="Open"
          onClick={e => { e.stopPropagation(); handleCardClick(); }}
        >
          Review
        </button>
      </div>
    </div>
  );
};

export default ProjectCard;
