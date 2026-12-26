/**
 * Portfolio analysis: asks the backend to start the analysis for every
 * patent in one folder (POST /api/portfolio-analysis/<folder_id>).
 * The backend starts the same live analysis as "Run analysis" on the
 * patent detail page for each patent, and those keep running in the
 * background.
 *
 * The state lives here (outside React) so the result stays visible when
 * the user moves between pages.
 */
import { patentApi } from '../api/patentApi';

const IDLE = {
  starting: false,
  finished: false,
  folderId: null,
  folderName: '',
  started: 0,
  skipped: 0,
  errors: 0,
  details: [],   // [{ id, kind: 'skipped' | 'error', reason }]
  message: '',
  error: null,
};

let state = { ...IDLE };
const listeners = new Set();

const set = (patch) => {
  state = { ...state, ...patch };
  listeners.forEach((fn) => fn(state));
};

export const getPortfolioState = () => state;

export const subscribePortfolio = (fn) => {
  listeners.add(fn);
  fn(state);
  return () => listeners.delete(fn);
};

// Patents in no folder use the literal path value "unsorted"
const apiFolderId = (folderId) =>
  folderId === '__unsorted__' || !folderId ? 'unsorted' : folderId;

// The response lists or counts what started, what was skipped and any errors.
// Read either form so the summary works whichever the backend sends.
const countOf = (data, keys) => {
  for (const k of keys) {
    const v = data?.[k];
    if (Array.isArray(v)) return v.length;
    if (typeof v === 'number') return v;
    if (v && typeof v === 'object') return Object.keys(v).length;
  }
  return 0;
};

const listOf = (data, keys) => {
  for (const k of keys) {
    const v = data?.[k];
    if (Array.isArray(v)) return v;
    if (v && typeof v === 'object') {
      return Object.entries(v).map(([id, reason]) => ({ case_id: id, reason }));
    }
  }
  return [];
};

const idOf = (item) => {
  if (typeof item === 'string') return item;
  const id = item?.case_id || item?.id || item?._id || '';
  return String(id).split('_').pop();
};

const reasonOf = (item) => {
  if (typeof item === 'string') return '';
  const r = item?.reason || item?.error || item?.message || '';
  return typeof r === 'string' ? r : JSON.stringify(r);
};

const summarise = (data) => {
  const skippedList = listOf(data, ['skipped', 'skipped_cases']);
  const errorList = listOf(data, ['errors', 'failed', 'error_cases']);
  return {
    started: countOf(data, ['started', 'started_cases', 'started_count']),
    skipped: countOf(data, ['skipped', 'skipped_cases', 'skipped_count']),
    errors: countOf(data, ['errors', 'failed', 'error_cases', 'error_count']),
    details: [
      ...skippedList.map((x) => ({ id: idOf(x), kind: 'skipped', reason: reasonOf(x) })),
      ...errorList.map((x) => ({ id: idOf(x), kind: 'error', reason: reasonOf(x) })),
    ],
    message: typeof data?.message === 'string' ? data.message : '',
  };
};

/** Start the analysis for one folder (or "unsorted"). */
export const runPortfolioAnalysis = async ({ folderId, folderName } = {}) => {
  if (state.starting) return;
  set({ ...IDLE, starting: true, folderId, folderName });
  try {
    const data = await patentApi.startPortfolioAnalysis(apiFolderId(folderId));
    if (data && data.success === false) {
      throw new Error(data.message || data.error || 'Portfolio analysis could not start');
    }
    set({ ...summarise(data || {}), starting: false, finished: true });
  } catch (err) {
    set({
      starting: false,
      finished: true,
      error: err?.message || 'Portfolio analysis could not start',
    });
  }
};

export const clearPortfolioResult = () => {
  if (!state.starting) set({ ...IDLE });
};
