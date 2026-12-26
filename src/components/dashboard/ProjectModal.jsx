import { Upload, FileText, Layers } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { addPatent } from '../../store/slices/patentSlice';
import { patentApi } from '../../api/patentApi';

const FILING_DATE_MIN = '1950-01-01';


const CURRENT_STATUS_OPTIONS = [
  'Aborted', 'Patented', 'Expired', 'Payment Pending',
  'Rejected', 'Withdrawn', 'Processing'
];

function formatLocalDateInputValue(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// ─── Step 1: Upload Patent ────────────────────────────────────────────────────

const UploadPatentStep = ({ onClose, onContinue }) => {
  const navigate = useNavigate();
  
  const [activeTab, setActiveTab]             = useState('upload');
  const [projectName, setProjectName]         = useState('');
  const [localPatentId, setLocalPatentId]     = useState('');
  const [projectKeywords, setProjectKeywords] = useState('');
  const [filingDate, setFilingDate]           = useState('');
  const [currentStatus, setCurrentStatus]     = useState('Processing');
  const [inventors, setInventors]             = useState('');
  const [patentNumber, setPatentNumber]       = useState('');
  const [selectedFile, setSelectedFile]       = useState(null);
  const [loading, setLoading]                 = useState(false);
  const [loadingStatus, setLoadingStatus]     = useState('');
  const [error, setError]                     = useState('');

  // ── Batch upload state ────────────────────────────────────────────────────
  const [batchFiles, setBatchFiles]           = useState([]);
  const [batchLoading, setBatchLoading]       = useState(false);
  const [batchResults, setBatchResults]       = useState(null); // { success, failed }
  const [batchError, setBatchError]           = useState('');
  const [batchProgress, setBatchProgress]     = useState(0); // 0-100

  const filingDateMax = formatLocalDateInputValue(new Date());

  const BATCH_ACCEPT = '.csv,.xlsx,.xls';
  const BATCH_MAX_FILES = 50;
  const BATCH_MAX_SIZE_MB = 100;

  const isValid =
    activeTab === 'upload'
      ? !!(projectName.trim() && selectedFile && localPatentId.trim())
      : activeTab === 'patentId'
      ? !!patentNumber.trim()
      : batchFiles.length > 0; // batch tab

  // ── Single file handlers (existing) ──────────────────────────────────────
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) { alert('File size exceeds 50 MB'); return; }
    setSelectedFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) { alert('File size exceeds 50 MB'); return; }
    if (!file.type.includes('pdf')) { alert('Please upload a PDF file'); return; }
    setSelectedFile(file);
  };

  // ── Batch file handlers ───────────────────────────────────────────────────
  const addBatchFiles = (incoming) => {
    const allowed = ['text/csv', 'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'];
    const valid = Array.from(incoming).filter(f => {
      const ext = f.name.split('.').pop().toLowerCase();
      return allowed.includes(f.type) || ['csv','xlsx','xls'].includes(ext);
    });
    if (valid.length === 0) { setBatchError('Only CSV or Excel files are supported.'); return; }

    setBatchFiles(prev => {
      const names = new Set(prev.map(f => f.name));
      const merged = [...prev, ...valid.filter(f => !names.has(f.name))];
      if (merged.length > BATCH_MAX_FILES) {
        setBatchError(`Maximum ${BATCH_MAX_FILES} files allowed.`);
        return prev;
      }
      const totalMB = merged.reduce((s, f) => s + f.size, 0) / 1024 / 1024;
      if (totalMB > BATCH_MAX_SIZE_MB) {
        setBatchError(`Total size exceeds ${BATCH_MAX_SIZE_MB} MB.`);
        return prev;
      }
      setBatchError('');
      return merged;
    });
  };

  const handleBatchFileInput = (e) => {
    if (e.target.files?.length) addBatchFiles(e.target.files);
    e.target.value = '';
  };

  const handleBatchDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files?.length) addBatchFiles(e.dataTransfer.files);
  };

  const removeBatchFile = (name) =>
    setBatchFiles(prev => prev.filter(f => f.name !== name));

  const formatBytes = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  };

  const getFileIcon = (name) => {
    const ext = name.split('.').pop().toLowerCase();
    if (ext === 'csv') return '📋';
    if (['xlsx','xls'].includes(ext)) return '📊';
    return '📄';
  };

  // ── Batch submit ──────────────────────────────────────────────────────────
  const handleBatchUpload = async () => {
    setBatchError('');
    setBatchLoading(true);
    setBatchProgress(0);
    setBatchResults(null);

    const results = { success: [], failed: [] };
    const total = batchFiles.length;

    for (let i = 0; i < total; i++) {
      const file = batchFiles[i];
      try {
        // Each file is uploaded as its own patent case
        const formData = new FormData();
        formData.append('file', file);
        formData.append('source', 'batch');

        await patentApi.batchUploadFile(formData); // adjust to your actual API method
        results.success.push(file.name);
      } catch (err) {
        results.failed.push({ name: file.name, reason: err?.message || 'Upload failed' });
      }
      setBatchProgress(Math.round(((i + 1) / total) * 100));
    }

    setBatchResults(results);
    setBatchLoading(false);

    /*if (results.failed.length === 0) {
      // All succeeded — close and let parent know
      setTimeout(() => onContinue({ skipStep2: true, batchDone: true }), 1200);
    }*/
    if (results.failed.length === 0) {
      setTimeout(() => {
        onClose();
        navigate('/dashboard');
      }, 1200);
    }
  };

  // ── Existing single-path continue ────────────────────────────────────────
  const handleContinue = async () => {
    if (activeTab === 'batch') { handleBatchUpload(); return; }

    setError('');
    setLoading(true);

    try {
      if (activeTab === 'patentId') {
        setLoadingStatus('fetching');
        const data = await patentApi.fetchFromUspto(patentNumber.trim());
        if (!data.success) throw new Error(data.message || 'USPTO fetch failed');

       // let caseDetails = data.case_data;
       let caseDetails = data.case_data || {};
        const desc   = caseDetails.description || '';
        const status = caseDetails.status || '';

      // Description generation moved to patent detail page.
       /* if (desc === status || desc.split(' ').length < 10) {
          try {
            setLoadingStatus('describing');
            const summaryData = await patentApi.generateDescription(data.case_id);
            if (summaryData.summary) caseDetails.description = summaryData.summary;
          } catch (e) {
            console.warn('Summary generation failed, continuing anyway', e);
          }
        }*/

        const caseId   = data.case_id;
        const keywords = caseDetails.keywords || [];

        // Description generation and claims fetching are handled
        // on the patent detail page after the patent finishes loading.
        /*const keywords = caseDetails.keywords || [];

        setLoadingStatus('claims');
        let claims = [];
        try {
          claims = await patentApi.getClaims(caseId);
        } catch (e) {
          console.warn('getClaims failed (non-blocking):', e.message);
        }

        if (claims.length > 0) {
          await patentApi.updateCase(caseId, { claims }).catch(() => {});
        }*/

       // onContinue({ skipStep2: true, caseId });
       onContinue({ skipStep2: true, caseId: data.case_id });

      } else {
        onContinue({
          projectName,
          activeTab,
          file: selectedFile,
          caseDetails: null,
          caseId: null,
          patentId: `local_${localPatentId.trim()}`,
          inventors: inventors.trim(),
          keywords: projectKeywords.trim(),
          filingDate,
          currentStatus,
        });
      }

    } catch (err) {
      setError(err?.message || 'Failed to fetch patent. Please try again.');
    } finally {
      setLoading(false);
      setLoadingStatus('');
    }
  };

  const handleCancel = () => {
    if (window.confirm('Are you sure you want to cancel? Your progress will be lost.')) onClose();
  };

  const patentIdLoadingLabel =
    loadingStatus === 'fetching'   ? 'Fetching patent information…' :
    //loadingStatus === 'describing' ? 'Generating description…'      :
    //loadingStatus === 'claims'     ? 'Isolating claims…'            :
    'Processing…';

  const totalBatchMB = (batchFiles.reduce((s, f) => s + f.size, 0) / 1024 / 1024).toFixed(2);

  return (
    <>
      {/* Header */}
      <div className="pm-header">
        <div className="pm-header-left">
          <div className="pm-icon">{activeTab === 'batch' ? '📦' : '📄'}</div>
          <div>
            <h2 className="pm-title">New Patent Analysis</h2>
            <p className="pm-subtitle">
              {activeTab === 'patentId' ? 'Step 1 of 1 — Patent ID'
               : activeTab === 'batch'  ? 'Batch Upload'
               : 'Step 1 of 2 — Upload Patent'}
            </p>
          </div>
        </div>
        <button onClick={handleCancel} className="pm-close" aria-label="Close">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>

      {/* Step indicator — upload tab only */}
      {activeTab === 'upload' && (
        <div className="pm-steps">
          <div className="pm-step active">
            <div className="pm-step-dot">1</div>
            <span>Upload</span>
          </div>
          <div className="pm-step-line" />
          <div className="pm-step">
            <div className="pm-step-dot">2</div>
            <span>Context</span>
          </div>
        </div>
      )}

      {/* Body */}
      <div className="pm-body">

        {/* Tabs — now 3 */}
        <div className="pm-tabs grid-cols-3">
          {[
            { key: 'upload',   icon: <Upload size={15} />, label: 'Upload File' },
            { key: 'patentId', icon: <FileText size={15} />, label: 'Patent ID'   },
            { key: 'batch',    icon: <Layers size={15} />, label: 'Batch Upload' },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => { setActiveTab(tab.key); setError(''); setBatchError(''); setBatchResults(null); }}
              className={`pm-tab${activeTab === tab.key ? ' active' : ''}`}
            >
              <span>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        {/* ── UPLOAD TAB ── */}
        {activeTab === 'upload' && (
          <div>
            <div className="pm-field">
              <label className="pm-label">Project Name <span className="pm-required">*</span></label>
              <input type="text" value={projectName} onChange={e => setProjectName(e.target.value)}
                placeholder="e.g., Foldable Display Hinge Analysis" className="pm-input" />
            </div>
            <div className="pm-field">
              <label className="pm-label">Patent ID <span className="pm-required">*</span></label>
              <div className="relative">
                <span className="absolute left-3.25 top-1/2 -translate-y-1/2 text-sm text-navy font-semibold pointer-events-none select-none">local_</span>
                <input type="text" value={localPatentId} onChange={e => setLocalPatentId(e.target.value)}
                  placeholder="US1234" className="pm-input pm-mono pl-15" />
              </div>
              <p className="pm-hint">Stored as <code className="text-xs text-navy">local_{localPatentId || 'US1234'}</code> — required</p>
            </div>
            <label htmlFor="file-upload" className="pm-dropzone" onDragOver={e => e.preventDefault()} onDrop={handleDrop}>
              <div className="pm-dropzone-icon"><Upload size={28} strokeWidth={1.5} /></div>
              <p className="pm-dropzone-title">Click to upload or drag and drop</p>
              <p className="pm-dropzone-sub">PDF or Patent Portfolio · Max 50 MB</p>
              <input id="file-upload" type="file" accept=".pdf" className="hidden" onChange={handleFileChange} />
            </label>
            {selectedFile && (
              <div className="pm-file-pill">
                <FileText size={18} className="shrink-0 text-navy" />
                <div>
                  <p className="pm-file-name">{selectedFile.name}</p>
                  <p className="pm-file-size">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
                </div>
                <button className="pm-file-remove" onClick={() => setSelectedFile(null)}>×</button>
              </div>
            )}
            <div className="pm-field">
              <label className="pm-label">Keywords</label>
              <input type="text" value={projectKeywords} onChange={e => setProjectKeywords(e.target.value)}
                placeholder="e.g., AI, Machine Learning, Neural Networks" className="pm-input" />
              <p className="pm-hint">Separate multiple keywords with commas</p>
            </div>
            <div className="pm-row">
              <div className="pm-field">
                <label className="pm-label" htmlFor="filing-date">Filing Date</label>
                <input id="filing-date" type="date" min={FILING_DATE_MIN} max={filingDateMax}
                  value={filingDate} onChange={e => setFilingDate(e.target.value)} className="pm-input" />
              </div>
              <div className="pm-field">
                <label className="pm-label" htmlFor="current-status">Status</label>
                <select id="current-status" value={currentStatus} onChange={e => setCurrentStatus(e.target.value)}
                  className="pm-input pm-select">
                  {CURRENT_STATUS_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>
            </div>
            <div className="pm-field">
              <label className="pm-label">Inventors</label>
              <input type="text" value={inventors} onChange={e => setInventors(e.target.value)}
                placeholder="e.g., Jane Doe, John Smith" className="pm-input" />
            </div>
          </div>
        )}

        {/* ── PATENT ID TAB ── */}
        {activeTab === 'patentId' && (
          <div>
            <div className="pm-field">
              <label className="pm-label">Patent Number <span className="pm-required">*</span></label>
              <input type="text" value={patentNumber} onChange={e => setPatentNumber(e.target.value)}
                placeholder="e.g., US10203040B2" className="pm-input pm-mono" />
              <p className="pm-hint">We'll automatically fetch your patent</p>
            </div>
            <div className="flex gap-2.5 items-start bg-press border border-navy/18 rounded-xl py-3 px-3.5 mb-3.5">
              <span className="text-sm shrink-0">⚡</span>
              <div>
                <p className="text-xs font-semibold text-navy mb-0.75">Fully automatic</p>
                <p className="text-xs font-semibold text-navy mb-0.75">We'll create your patent</p>
                <p className="text-xs text-body m-0 leading-[1.5]">
                  To start the infringement analysis, click <strong className="text-navy">Start Analysis</strong> on the detail page.
                </p>
              </div>
            </div>
            <div className="pm-formats">in
              <div className="pm-formats-title">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                </svg>
                Supported Formats
              </div>
              <div className="pm-formats-grid">
                {[
                  { label: 'US Granted',   examples: 'US10203040B2, US-10203040-B2' },
                  { label: 'US Pre-grant', examples: 'US20240412550A1' },
                  { label: 'EP Patents',   examples: 'EP1234567, EP-1234567-A1' },
                  { label: 'WO Patents',   examples: 'WO2023123456' },
                ].map(f => (
                  <div key={f.label} className="pm-format-item">
                    <span className="pm-format-label">{f.label}</span>
                    <span className="pm-format-ex">{f.examples}</span>
                  </div>
                ))}
              </div>
            </div>
            {loading && (
              <div className="flex flex-col gap-2 mt-4 py-3 px-3.5 bg-tint border border-line rounded-xl">
                {[
                  { key: 'fetching',   label: 'Fetching patent information…' },
                 // { key: 'describing', label: 'Generating description'       },
                  //{ key: 'claims',     label: 'Isolating claims'             },
                ].map((s, i, arr) => {
                  const keys    = arr.map(a => a.key);
                  const current = keys.indexOf(loadingStatus);
                  const mine    = keys.indexOf(s.key);
                  const isDone  = mine < current;
                  const isActive = mine === current;
                  return (
                    <div key={s.key} className="flex items-center gap-2.5">
                      <div className={`size-5 rounded-full shrink-0 flex items-center justify-center transition-all ${isDone ? 'bg-navy' : isActive ? 'bg-press' : 'bg-line'} ${isActive ? 'border-2 border-navy' : 'border-2 border-transparent'}`}>
                        {isDone ? (
                          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="var(--color-white)" strokeWidth="3" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>
                        ) : isActive ? (
                          <div className="size-2 rounded-full border-2 border-navy border-t-transparent animate-spin" />
                        ) : (
                          <div className="size-1.5 rounded-full bg-soft" />
                        )}
                      </div>
                      <span className={`text-xs transition-all ${isDone ? 'text-navy' : isActive ? 'text-ink' : 'text-soft'} ${isActive ? 'font-semibold' : 'font-normal'}`}>{s.label}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── BATCH UPLOAD TAB ── */}
        {activeTab === 'batch' && (
          <div>
            {/* Info banner */}
            <div className="flex gap-2.5 items-start bg-press border border-navy/18 rounded-xl py-3 px-3.5 mb-4">
              <Layers size={16} className="mt-1 shrink-0 text-navy" />
              <div>
                <p className="text-xs font-semibold text-navy mb-0.75">Batch patent upload</p>
                <p className="text-xs text-body m-0 leading-[1.5]">
                  Upload a CSV or Excel file containing multiple patents. Each row is processed as a separate patent case. Max {BATCH_MAX_FILES} files · {BATCH_MAX_SIZE_MB} MB total.
                </p>
              </div>
            </div>

            {/* Drop zone */}
            <label
              htmlFor="batch-file-upload"
              className="pm-dropzone mb-3.5"
              onDragOver={e => e.preventDefault()}
              onDrop={handleBatchDrop}
            >
              <div className="pm-dropzone-icon">📊</div>
              <p className="pm-dropzone-title">Click to add files or drag and drop</p>
              <p className="pm-dropzone-sub">CSV, XLSX, XLS · Multiple files supported</p>
              <input
                id="batch-file-upload"
                type="file"
                accept={BATCH_ACCEPT}
                multiple
                className="hidden"
                onChange={handleBatchFileInput}
              />
            </label>

            {/* File list */}
            {batchFiles.length > 0 && !batchResults && (
              <div className="mb-3.5">
                {/* Summary bar */}
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-body">
                    {batchFiles.length} file{batchFiles.length !== 1 ? 's' : ''} · {totalBatchMB} MB
                  </span>
                  <button
                    onClick={() => setBatchFiles([])}
                    className="[all:unset] cursor-pointer text-xs text-soft py-0.5 px-2 border border-line rounded-lg transition-colors"
                  >
                    Clear all
                  </button>
                </div>

                {/* File rows */}
                <div className="border border-line rounded-xl overflow-hidden">
                  {batchFiles.map((file, idx) => (
                    <div key={file.name} className={`flex items-center gap-2.5 py-2.25 px-3.25 ${idx < batchFiles.length - 1 ? 'border-b border-b-line' : 'border-b-0'} ${idx % 2 === 0 ? 'bg-transparent' : 'bg-ink/2'}`}>
                      <span className="text-sm shrink-0">{getFileIcon(file.name)}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-navy m-0 whitespace-nowrap overflow-hidden text-ellipsis">{file.name}</p>
                        <p className="text-xs text-soft m-0">
                          {formatBytes(file.size)}
                        </p>
                      </div>
                      <span className="text-xs text-navy bg-press py-0.5 px-1.75 rounded-lg">
                        {file.name.split('.').pop().toUpperCase()}
                      </span>
                      {!batchLoading && (
                        <button
                          onClick={() => removeBatchFile(file.name)}
                          className="[all:unset] cursor-pointer shrink-0 size-5.5 rounded-full flex items-center justify-center text-soft text-sm leading-none transition-colors hover:bg-danger-tint hover:text-danger"
                        >×</button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Progress bar while uploading */}
            {batchLoading && (
              <div className="mb-3.5 py-3.5 px-4 bg-tint border border-line rounded-xl">
                <div className="flex justify-between mb-2">
                  <span className="text-xs font-semibold text-ink">
                    Uploading files…
                  </span>
                  <span className="text-xs text-navy">
                    {batchProgress}%
                  </span>
                </div>
                <div className="h-1.5 bg-ink/8 rounded-lg overflow-hidden">
                  <div className="h-full bg-navy rounded-lg transition-[width] duration-500" style={{ width: `${batchProgress}%` }} />
                </div>
                <p className="text-xs text-soft mt-2">
                  Processing {batchFiles.length} file{batchFiles.length !== 1 ? 's' : ''}…
                </p>
              </div>
            )}

            {/* Results summary */}
            {batchResults && (
              <div className="mb-3.5">
                {batchResults.success.length > 0 && (
                  <div className="flex gap-2.5 items-start bg-press border border-navy/22 rounded-xl py-3 px-3.5 mb-2">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-navy)" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>
                    <div>
                      <p className="text-xs font-semibold text-navy mb-0.5">
                        {batchResults.success.length} file{batchResults.success.length !== 1 ? 's' : ''} uploaded successfully
                      </p>
                      <p className="text-xs text-body m-0">
                        Patent cases are being created and will appear in your dashboard shortly.
                      </p>
                    </div>
                  </div>
                )}
                {batchResults.failed.length > 0 && (
                  <div className="bg-danger-tint border border-danger/18 rounded-xl py-3 px-3.5">
                    <p className="text-xs font-semibold text-danger mb-1.5">
                      {batchResults.failed.length} file{batchResults.failed.length !== 1 ? 's' : ''} failed
                    </p>
                    {batchResults.failed.map(f => (
                      <p key={f.name} className="text-xs text-danger my-0.5 mx-0">
                        <strong>{f.name}</strong> — {f.reason}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Template download hint */}
            {!batchResults && (
              <div className="pm-formats">
                <div className="pm-formats-title">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                  </svg>
                  Expected columns
                </div>
                <div className="pm-formats-grid">
                  {[
                    { label: 'Required', examples: 'patent_id, title' },
                    { label: 'Optional', examples: 'inventors, filing_date' },
                    { label: 'Optional', examples: 'status, keywords'  },
                    { label: 'Optional', examples: 'description'       },
                  ].map((f, i) => (
                    <div key={i} className="pm-format-item">
                      <span className="pm-format-label">{f.label}</span>
                      <span className="pm-format-ex">{f.examples}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {batchError && (
              <div className="pm-error mt-2.5">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
                  <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
                </svg>
                {batchError}
              </div>
            )}
          </div>
        )}

        {/* General error (upload / patent ID tabs) */}
        {error && activeTab !== 'batch' && (
          <div className="pm-error">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
              <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
            </svg>
            {error}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="pm-footer">
        <button onClick={handleCancel} className="pm-btn-ghost" disabled={loading || batchLoading}>Cancel</button>
        {/* Hide primary CTA once batch results show fully successful */}
        {!(activeTab === 'batch' && batchResults && batchResults.failed.length === 0) && (
          <button
            onClick={handleContinue}
            disabled={!isValid || loading || batchLoading}
            className="pm-btn-primary"
          >
            {(loading || batchLoading) ? (
              <>
                <span className="pm-spinner" />
                {activeTab === 'patentId' ? patentIdLoadingLabel
                  : activeTab === 'batch'  ? `Uploading… ${batchProgress}%`
                  : 'Loading…'}
              </>
            ) : (
              <>
                {activeTab === 'patentId' ? 'Fetch & Create Patent'
                  : activeTab === 'batch'  ? `Upload ${batchFiles.length > 0 ? batchFiles.length + ' ' : ''}File${batchFiles.length !== 1 ? 's' : ''}`
                  : 'Continue'}
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
                </svg>
              </>
            )}
          </button>
        )}
        {activeTab === 'batch' && batchResults && batchResults.failed.length === 0 && (
          <button onClick={() => onClose()} className="pm-btn-primary">
            Done
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </button>
        )}
      </div>
    </>
  );
};

// ─── Step 2: Add Context (upload tab only) ────────────────────────────────────

const AddContextStep = ({ step1Data, onBack, onClose, onSuccess }) => {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [context, setContext]             = useState(step1Data?.caseDetails?.description || '');
  const [loading, setLoading]             = useState(false);
  const [loadingStatus, setLoadingStatus] = useState('');
  const [error, setError]                 = useState('');

  const handleBack = () => {
    if (window.confirm('Are you sure you want to go back? Your progress will be lost.')) onBack();
  };

  const handleStartAnalysis = async () => {
    setError('');
    setLoading(true);
    try {
      let caseId = step1Data.caseId;

      if (!caseId) {
        setLoadingStatus('creating');

        const keywordsArray = step1Data.keywords
          ? step1Data.keywords.split(',').map(k => k.trim()).filter(Boolean)
          : [];

        const caseDetails = {
          ...(step1Data.caseDetails || {}),
          title:        step1Data.projectName,
          description:  context,
          _id:          step1Data.patentId,
          inventors:    step1Data.inventors    || '',
          keywords:     keywordsArray,
          filing_date:  step1Data.filingDate   || '',
          status:       step1Data.currentStatus || '',
          source:       'manual',
        };

        const created = await patentApi.createPatent(caseDetails);
        caseId = created.case_id;
        if (created.case_data) dispatch(addPatent(created.case_data));

        if (step1Data.file) {
          setLoadingStatus('uploading');
          try {
            await patentApi.uploadFileToCase(caseId, step1Data.file);
          } catch (uploadErr) {
            console.warn('⚠️ File upload failed (non-blocking):', uploadErr.message);
          }
        }
      }

      onSuccess?.();
     // navigate(`/patent-detail?id=${caseId}`);
        navigate(`/dashboard`);
    } catch (err) {
      setError(err?.message || 'Error occurred while creating patent. Please try again.');
    } finally {
      setLoading(false);
      setLoadingStatus('');
    }
  };

  return (
    <>
      <div className="pm-header">
        <div className="pm-header-left">
          <div className="pm-icon">🔍</div>
          <div>
            <h2 className="pm-title">New Patent Analysis</h2>
            <p className="pm-subtitle">Step 2 of 2 — Add Context</p>
          </div>
        </div>
        <button onClick={() => { if (window.confirm('Cancel? Progress will be lost.')) onClose(); }} className="pm-close" aria-label="Close">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>

      <div className="pm-steps">
        <div className="pm-step done">
          <div className="pm-step-dot">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </div>
          <span>Upload</span>
        </div>
        <div className="pm-step-line active" />
        <div className="pm-step active">
          <div className="pm-step-dot">2</div>
          <span>Context</span>
        </div>
      </div>

      <div className="pm-body">
        <div className="pm-banner">
          <div className="pm-banner-ico">💬</div>
          <div>
            <h3 className="pm-banner-title">Put the Armor on the Warrior</h3>
            <p className="pm-banner-desc">Help our AI understand your patent better. Provide context about core novelty, defensive goals, or specific technical elements to focus on.</p>
          </div>
        </div>

        <div className="pm-field">
          <label className="pm-label">Patent Reference</label>
          <div className="pm-readonly">{step1Data?.patentId || step1Data?.file?.name || '—'}</div>
        </div>

        {(step1Data.inventors || step1Data.keywords || step1Data.filingDate) && (
          <div className="pm-field">
            <label className="pm-label">Captured Details</label>
            <div className="bg-tint border border-line rounded-xl py-2.5 px-3.25 flex flex-col gap-1.5">
              {step1Data.inventors && (
                <div className="flex gap-2 items-baseline">
                  <span className="text-xs text-soft shrink-0 w-16">Inventors</span>
                  <span className="text-sm text-body">{step1Data.inventors}</span>
                </div>
              )}
              {step1Data.keywords && (
                <div className="flex gap-2 items-baseline">
                  <span className="text-xs text-soft shrink-0 w-16">Keywords</span>
                  <span className="text-sm text-body">{step1Data.keywords}</span>
                </div>
              )}
              {step1Data.filingDate && (
                <div className="flex gap-2 items-baseline">
                  <span className="text-xs text-soft shrink-0 w-16">Filed</span>
                  <span className="text-sm text-body">{step1Data.filingDate}</span>
                </div>
              )}
              {step1Data.currentStatus && (
                <div className="flex gap-2 items-baseline">
                  <span className="text-xs text-soft shrink-0 w-16">Status</span>
                  <span className="text-sm text-body">{step1Data.currentStatus}</span>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="pm-field">
          <label className="pm-label">Context Description</label>
          <textarea
            value={context} onChange={e => setContext(e.target.value)} rows={5}
            placeholder={`Focus on the specific hinge mechanism for foldable displays.\nThe novelty lies in the dual-axis rotation system with friction reduction coating.\nLook for material overlaps in competing devices in smartphone and tablet markets.`}
            className="pm-input pm-textarea"
          />
          <p className="pm-hint">Be specific about technical details, target markets, and key differentiators</p>
        </div>

        <div className="pm-ai-questions">
          <div className="pm-ai-title">
            <span className="pm-ai-badge">AI</span>
            Refinement Questions
          </div>
          <div className="pm-ai-list">
            {['Should we also analyze specific material compositions?', "Are there particular jurisdictions you're concerned about?"].map((q, i) => (
              <div key={i} className="pm-ai-q">
                <span className="pm-ai-q-label">Q{i + 1}</span>
                <span>{q}</span>
              </div>
            ))}
          </div>
        </div>

        {error && (
          <div className="pm-error">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
              <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
            </svg>
            {error}
          </div>
        )}
      </div>

      <div className="pm-footer">
        <button onClick={handleBack} disabled={loading} className="pm-btn-ghost">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>
          </svg>
          Back
        </button>
        <button onClick={handleStartAnalysis} disabled={loading} className="pm-btn-primary">
          {loading ? (
            <>
              <span className="pm-spinner" />
              {loadingStatus === 'creating' ? 'Creating Patent…' : loadingStatus === 'uploading' ? 'Uploading File…' : 'Processing…'}
            </>
          ) : (
            <>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="5 3 19 12 5 21 5 3"/>
              </svg>
              Start creating patent
            </>
          )}
        </button>
      </div>
    </>
  );
};

// ─── Main Modal Shell ─────────────────────────────────────────────────────────

const ProjectModal = ({ isOpen, onClose }) => {
  const navigate                  = useNavigate();
  const [step, setStep]           = useState(1);
  const [step1Data, setStep1Data] = useState(null);

  useEffect(() => {
    if (isOpen) { setStep(1); setStep1Data(null); }
  }, [isOpen]);

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleStep1Continue = (data) => {
    if (data.skipStep2) {
      onClose();
      //if (!data.batchDone) navigate(`/patent-detail?id=${data.caseId}`);
      if (!data.batchDone) navigate(`/dashboard`);
      return;
    }
    setStep1Data(data);
    setStep(2);
  };

  const handleClose = () => { setStep(1); setStep1Data(null); onClose(); };

  return (
    <div className="pm-overlay" onClick={e => { if (e.target === e.currentTarget) handleClose(); }}>
      <div className="pm-shell">
        {step === 1 && <UploadPatentStep onClose={handleClose} onContinue={handleStep1Continue} />}
        {step === 2 && <AddContextStep step1Data={step1Data} onBack={() => setStep(1)} onClose={handleClose} onSuccess={handleClose} />}
      </div>
    </div>
  );
};

export default ProjectModal;
