// ===========================
// FILE: DocumentModal.jsx
// Modal for viewing patent documents inline.
// Matches the PatentDetailPage design system (CSS vars, Inconsolata, Libre Baskerville, etc.)
// ===========================

import { useEffect, useRef, useState, useCallback } from 'react';
import { X, Download, ExternalLink, FileText, ZoomIn, ZoomOut, RotateCw, ChevronLeft, ChevronRight } from 'lucide-react';

// ─── Helpers ─────────────────────────────────────────────────
const getFileExtension = (url = '') => url.split('.').pop().toLowerCase().split('?')[0];

const getFileType = (url = '') => {
  const ext = getFileExtension(url);
  if (ext === 'pdf')  return 'pdf';
  if (['xml', 'txt', 'html', 'htm', 'json'].includes(ext)) return 'text';
  if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(ext)) return 'image';
  return 'unknown';
};

const formatFileSize = (bytes) => {
  if (!bytes) return null;
  if (bytes < 1024)       return `${bytes} B`;
  if (bytes < 1048576)    return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
};

// ─── PDF Viewer ───────────────────────────────────────────────
const PdfViewer = ({ objectUrl, fileName }) => {
  const [zoom,     setZoom]     = useState(1);
  const [rotate,   setRotate]   = useState(0);
  const [loading,  setLoading]  = useState(true);
  const iframeRef = useRef(null);

  const zoomIn   = () => setZoom(z => Math.min(z + 0.25, 3));
  const zoomOut  = () => setZoom(z => Math.max(z - 0.25, 0.5));
  const rotateCw = () => setRotate(r => (r + 90) % 360);

  return (
    <div className="dm-pdf-wrap">
      <div className="dm-pdf-toolbar">
        <div className="dm-pdf-toolbar-left">
          <span className="dm-mono dm-filename">{fileName}</span>
        </div>
        <div className="dm-pdf-controls">
          <button className="dm-ctrl-btn" onClick={zoomOut}  title="Zoom out"><ZoomOut  size={13} /></button>
          <span   className="dm-mono dm-zoom-label">{Math.round(zoom * 100)}%</span>
          <button className="dm-ctrl-btn" onClick={zoomIn}   title="Zoom in"><ZoomIn   size={13} /></button>
          <div    className="dm-vsep" />
          <button className="dm-ctrl-btn" onClick={rotateCw} title="Rotate"><RotateCw size={13} /></button>
        </div>
      </div>

      <div className="dm-pdf-frame-wrap overflow-auto flex-1">
        {loading && (
          <div className="dm-center-msg">
            <div className="dm-spinner" />
            <span className="dm-mono dm-muted">Loading document…</span>
          </div>
        )}
        <iframe
          ref={iframeRef}
          src={objectUrl}
          title={fileName}
          onLoad={() => setLoading(false)}
          className="min-w-full h-full border-0 origin-top hidden transition-transform" style={{ width:     `${100 * zoom}%`, transform: `rotate(${rotate}deg)` }}
        />
      </div>
    </div>
  );
};

// ─── Text / XML Viewer ────────────────────────────────────────
const TextViewer = ({ content, fileName }) => {
  const ext = getFileExtension(fileName);
  return (
    <div className="dm-text-wrap">
      <div className="dm-text-header">
        <span className="dm-mono dm-filename">{fileName}</span>
        <span className="dm-ext-badge">.{ext}</span>
      </div>
      <pre className="dm-text-content">
        <code>{content}</code>
      </pre>
    </div>
  );
};

// ─── Image Viewer ─────────────────────────────────────────────
const ImageViewer = ({ objectUrl, fileName }) => {
  const [zoom,   setZoom]   = useState(1);
  const [rotate, setRotate] = useState(0);
  return (
    <div className="dm-img-wrap">
      <div className="dm-pdf-toolbar">
        <span className="dm-mono dm-filename">{fileName}</span>
        <div className="dm-pdf-controls">
          <button className="dm-ctrl-btn" onClick={() => setZoom(z => Math.max(z - 0.25, 0.25))} title="Zoom out"><ZoomOut  size={13} /></button>
          <span   className="dm-mono dm-zoom-label">{Math.round(zoom * 100)}%</span>
          <button className="dm-ctrl-btn" onClick={() => setZoom(z => Math.min(z + 0.25, 4))}    title="Zoom in"><ZoomIn   size={13} /></button>
          <div    className="dm-vsep" />
          <button className="dm-ctrl-btn" onClick={() => setRotate(r => (r + 90) % 360)} title="Rotate"><RotateCw size={13} /></button>
        </div>
      </div>
      <div className="dm-img-frame">
        <img
          src={objectUrl}
          alt={fileName}
          className="transition-transform max-w-full max-h-full object-contain" style={{ transform: `scale(${zoom}) rotate(${rotate}deg)` }}
        />
      </div>
    </div>
  );
};

// ─── Unsupported / Unknown file type ─────────────────────────
const UnknownViewer = ({ fileName, objectUrl, onDownload }) => (
  <div className="dm-center-msg dm-unknown-wrap">
    <div className="dm-unknown-icon">
      <FileText size={44} color="var(--color-navy)" strokeWidth={1.2} />
    </div>
    <p className="dm-unknown-name">{fileName}</p>
    <p className="dm-mono dm-muted mb-5">
      Preview not available for this file type.
    </p>
    <button className="btn-new" onClick={onDownload}>
      <Download size={14} /> Download File
    </button>
  </div>
);

// ─── Main DocumentModal ───────────────────────────────────────
/**
 * Props:
 *   doc        – { url, source, title?, size?, type? }  ← renamed from 'document' to avoid
 *                conflict with browser's window.document global
 *   index      – number (0-based doc index)
 *   total      – number (total docs in case)
 *   onClose    – () => void
 *   onNext     – () => void
 *   onPrev     – () => void
 *   fetchBlob  – async (doc) => Blob  ← receives full doc object, not just url
 */
const DocumentModal = ({ doc, index, total, onClose, onNext, onPrev, fetchBlob }) => {
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState(null);
  const [objectUrl,   setObjectUrl]   = useState(null);
  const [textContent, setTextContent] = useState(null);
  const [fileSize,    setFileSize]    = useState(null);

  // ── Derive display values from doc (not from window.document) ──
  const url      = doc?.url      || '';
  const source   = doc?.source   || '';
  const title    = doc?.title    || '';

  // For local docs the url is "documents/<uuid>" with no extension
  // so derive fileName from title if available, fallback to last url segment
  const fileName = title || url.split('/').pop() || `document-${index + 1}`;
  const fileType = getFileType(fileName);   // use fileName not url for extension
  const ext      = getFileExtension(fileName);

  // ── Fetch the doc blob on mount / when doc changes ──
  useEffect(() => {
    if (!url) return;
    let alive   = true;
    let blobUrl = null;

    const load = async () => {
      setLoading(true);
      setError(null);
      setObjectUrl(null);
      setTextContent(null);
      setFileSize(null);

      try {
        // ── FIX: pass the whole doc object so fetchBlob can route by source ──
        const blob = await fetchBlob(doc);
        if (!alive) return;

        setFileSize(blob.size);

        if (fileType === 'text') {
          const text = await blob.text();
          if (alive) setTextContent(text);
        } else {
          const mimeMap = { pdf: 'application/pdf', image: blob.type || 'image/png' };
          const mime    = mimeMap[fileType] || blob.type || 'application/octet-stream';
          blobUrl       = URL.createObjectURL(new Blob([blob], { type: mime }));
          if (alive) setObjectUrl(blobUrl);
        }
      } catch (err) {
        if (alive) setError(err?.message || 'Failed to load document.');
      } finally {
        if (alive) setLoading(false);
      }
    };

    load();

    return () => {
      alive = false;
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [url, fileType, fetchBlob]);  // url changing = doc changed

  // ── Keyboard navigation ──
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape')     onClose();
      if (e.key === 'ArrowRight') onNext?.();
      if (e.key === 'ArrowLeft')  onPrev?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, onNext, onPrev]);

  // ── Trap focus inside modal ──
  const modalRef = useRef(null);
  useEffect(() => {
    modalRef.current?.focus();
  }, []);

  // ── Download handler ──
  // ── FIX: use window.document explicitly to avoid shadowing ──
  const handleDownload = () => {
    if (!objectUrl && !textContent) return;
    const a    = window.document.createElement('a');
    a.href     = objectUrl || `data:text/plain;charset=utf-8,${encodeURIComponent(textContent)}`;
    a.download = fileName;
    a.click();
  };

  // ── Open in new tab ──
  const handleOpenExternal = () => {
    if (objectUrl) window.open(objectUrl, '_blank');
  };

  // ── Render the appropriate viewer ──
  const renderViewer = () => {
    if (loading) {
      return (
        <div className="dm-center-msg">
          <div className="dm-spinner" />
          <span className="dm-mono dm-muted">Loading document…</span>
        </div>
      );
    }

    if (error) {
      return (
        <div className="dm-center-msg">
          <div className="dm-error-icon">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--color-danger)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
          </div>
          <p className="dm-mono dm-muted text-danger mb-4">{error}</p>
          <button className="btn-export" onClick={() => window.open(url, '_blank')}>
            <ExternalLink size={13} /> Open Original URL
          </button>
        </div>
      );
    }

    if (fileType === 'pdf'   && objectUrl)   return <PdfViewer   objectUrl={objectUrl}  fileName={fileName} />;
    if (fileType === 'image' && objectUrl)   return <ImageViewer objectUrl={objectUrl}  fileName={fileName} />;
    if (fileType === 'text'  && textContent) return <TextViewer  content={textContent}  fileName={fileName} />;
    return <UnknownViewer fileName={fileName} objectUrl={objectUrl} onDownload={handleDownload} />;
  };

  return (
    <>
      {/* ── Backdrop ── */}
      <div className="dm-backdrop" onClick={onClose} aria-hidden="true" />

      {/* ── Modal shell ── */}
      <div
        className="dm-shell"
        role="dialog"
        aria-modal="true"
        aria-label={`Document viewer: ${fileName}`}
        ref={modalRef}
        tabIndex={-1}
        onClick={e => e.stopPropagation()}
      >

        {/* ── Modal header ── */}
        <header className="dm-header">
          <div className="dm-header-left">
            <span className="dm-ext-badge dm-ext-badge--lg">.{ext || 'doc'}</span>

            <div className="dm-header-meta">
              <span className="dm-header-title">{fileName}</span>
              <div className="dm-header-sub">
                {/* ── FIX: use source variable, not doc?.source (avoids any shadowing) ── */}
                {source && (
                  <span className="dm-mono dm-muted">
                    Source: {source === 'uspto' ? 'US Patent Office' : source}
                  </span>
                )}
                {fileSize && <span className="dm-mono dm-muted">{formatFileSize(fileSize)}</span>}
                <span className="dm-mono dm-muted">
                  Doc {index + 1} of {total}
                </span>
              </div>
            </div>
          </div>

          <div className="dm-header-right">
            {(objectUrl || textContent) && (
              <button className="dm-action-btn" onClick={handleDownload} title="Download">
                <Download size={14} />
                <span className="dm-action-label">Download</span>
              </button>
            )}

            {objectUrl && fileType !== 'pdf' && (
              <button className="dm-action-btn" onClick={handleOpenExternal} title="Open in new tab">
                <ExternalLink size={14} />
                <span className="dm-action-label">New Tab</span>
              </button>
            )}

            <button className="dm-close-btn" onClick={onClose} title="Close (Esc)" aria-label="Close document viewer">
              <X size={16} />
            </button>
          </div>
        </header>

        {/* ── Viewer body ── */}
        <div className="dm-body">
          {renderViewer()}
        </div>

        {/* ── Footer navigation ── */}
        {total > 1 && (
          <footer className="dm-footer">
            <button
              className="dm-nav-btn"
              onClick={onPrev}
              disabled={index === 0}
              title="Previous document (←)"
            >
              <ChevronLeft size={14} />
              <span className="dm-action-label">Previous</span>
            </button>

            <div className="dm-page-dots">
              {Array.from({ length: total }, (_, i) => (
                <div
                  key={i}
                  className={`dm-page-dot ${i === index ? 'active' : ''}`}
                  title={`Document ${i + 1}`}
                />
              ))}
            </div>

            <button
              className="dm-nav-btn"
              onClick={onNext}
              disabled={index === total - 1}
              title="Next document (→)"
            >
              <span className="dm-action-label">Next</span>
              <ChevronRight size={14} />
            </button>
          </footer>
        )}
      </div>

    </>
  );
};

export default DocumentModal;
