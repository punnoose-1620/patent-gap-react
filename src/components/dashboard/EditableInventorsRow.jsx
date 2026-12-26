import { useState, useEffect } from 'react';
import { User } from 'lucide-react';
import { patentApi } from '../../api/patentApi';

const EditableInventorsRow = ({ caseId, initialValue, onSave }) => {
  const [editing, setEditing] = useState(false);
  const [value,   setValue]   = useState(initialValue || '');
  const [saving,  setSaving]  = useState(false);

  // Keep in sync if parent reloads caseData
  useEffect(() => { setValue(initialValue || ''); }, [initialValue]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const asArray = value.split(',').map(s => s.trim()).filter(Boolean);
      await patentApi.updateCase(caseId, { inventors: asArray });
      onSave(asArray);
      setEditing(false);
    } catch (err) {
      alert(`Failed to save inventors: ${err?.message || 'Unknown error'}`);
    } finally {
      setSaving(false);
    }
  };

  if (!editing) {
    return (
      <div className="pd-info-row pd-info-row--edit">
        <div className="pd-info-label-wrap">
          <User size={13} color="var(--color-soft)" className="shrink-0" />
          <span className="pd-info-label">Inventors</span>
        </div>
        <span className="pd-info-value flex-1">{value || 'Not specified'}</span>
        <button
          onClick={() => setEditing(true)}
          title="Edit inventors"
          className="icon-btn"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor"
               strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
          </svg>
        </button>
      </div>
    );
  }

  return (
    <div className="grid gap-2 py-2.5">
      <div className="pd-info-label-wrap">
        <User size={13} color="var(--color-soft)" className="shrink-0" />
        <span className="pd-info-label">Inventors</span>
      </div>
      <input
        type="text"
        value={value}
        onChange={e => setValue(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') handleSave(); if (e.key === 'Escape') setEditing(false); }}
        placeholder="Jane Smith, John Doe"
        className="app-input"
        autoFocus
      />
      <div className="text-xs text-soft">Separate multiple inventors with commas</div>
      <div className="flex gap-1.5">
        <button className={`btn-new btn-sm ${saving ? 'opacity-60' : 'opacity-100'}`} onClick={handleSave} disabled={saving}>
          {saving ? 'Saving…' : 'Save'}
        </button>
        <button className="btn-export btn-sm" onClick={() => setEditing(false)} disabled={saving}>
          Cancel
        </button>
      </div>
    </div>
  );
};
export default EditableInventorsRow;