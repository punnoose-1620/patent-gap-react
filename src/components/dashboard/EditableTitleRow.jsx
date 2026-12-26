// FILE: src/components/dashboard/EditableTitleRow.jsx

import { useState } from 'react';
import { patentApi } from '../../api/patentApi';
import { useDispatch } from 'react-redux';
import { updatePatent } from '../../store/slices/patentSlice';

const EditableTitleRow = ({ caseId, initialValue, onSave, field = 'title' }) => {
  const dispatch = useDispatch();
  const [editing, setEditing] = useState(false);
  const [draft,   setDraft]   = useState('');
  const [saving,  setSaving]  = useState(false);

  const handleSave = async () => {
    if (!draft.trim() || draft.trim() === initialValue) {
      setEditing(false);
      return;
    }
    try {
      setSaving(true);
      await patentApi.updateCase(caseId, { [field]: draft.trim() });
      dispatch(updatePatent({ _id: caseId, [field]: draft.trim() }));
      onSave?.(draft.trim());
    } catch (err) {
      alert(`Failed to save ${field}: ${err?.message || 'Unknown error'}`);
    } finally {
      setSaving(false);
      setEditing(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter')  handleSave();
    if (e.key === 'Escape') setEditing(false);
  };

  if (editing) {
  return (
    <div className="flex items-center gap-2 flex-wrap w-full">
      <input
        autoFocus
        value={draft}
        onChange={e => setDraft(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={saving}
        className={`font-serif text-inherit font-semibold text-current bg-transparent border-0 border-b-2 border-b-current rounded-none py-0.5 px-0 outline-none w-full min-w-50 transition-colors leading-[1.2] focus:border-b-gold ${saving ? 'opacity-60' : 'opacity-100'}`}
      />
      <div className="flex gap-1.5 shrink-0">
        <button
          className={`btn-new btn-sm ${saving ? 'opacity-70' : 'opacity-100'}`}
          onClick={handleSave}
          disabled={saving}
        >
          {saving ? 'Saving…' : 'Save'}
        </button>
        <button
          className="btn-export btn-sm"
          onClick={() => setEditing(false)}
          disabled={saving}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

  return (
    <div
      onClick={() => { setDraft(initialValue); setEditing(true); }}
      title="Click to edit title"
      className="cursor-pointer"
    >
      {initialValue || 'Untitled Case'}
      <svg
        width="18" height="18" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round"
        className="ml-3 inline-block align-baseline opacity-75"
      >
        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
      </svg>
    </div>
  );
};

export default EditableTitleRow;