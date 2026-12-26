import { useState, useRef, useEffect } from 'react'
import { Folder, Plus, MoreVertical, Pencil, Trash2 } from 'lucide-react'
import { useFolders, UNSORTED_ID } from '../../hooks/useFolders'

/**
 * Sidebar "FOLDERS" section, styled to match the existing sb-* classes in
 * DashboardSidebar.jsx. Drop it in as its own section between NAV_ITEMS
 * groups (folders are dynamic/per-user, so they can't live in the static
 * NAV_ITEMS array).
 *
 * Usage inside DashboardSidebar.jsx:
 *   <div className="sb-hr" />
 *   <FoldersNav activeFolderId={activeFolderId} onSelectFolder={(id) => {
 *     onSelectFolder(id)          // lift this up to DashboardPage
 *     navigate('/dashboard')
 *   }} />
 */
export default function FoldersNav({ activeFolderId, onSelectFolder }) {
  const { folders, loading, error, createFolder, renameFolder, deleteFolder } = useFolders()

  const [isCreating, setIsCreating] = useState(false)
  const [newName, setNewName] = useState('')
  const [busy, setBusy] = useState(false)
  const [menuOpenId, setMenuOpenId] = useState(null)
  const [renamingId, setRenamingId] = useState(null)
  const [renameValue, setRenameValue] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const containerRef = useRef(null)

  const renameHandledRef = useRef(false)   

  useEffect(() => {
    const onDocClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setMenuOpenId(null)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  const handleCreate = async () => {
    const name = newName.trim()
    if (!name || busy) return
    setBusy(true)
    try {
      await createFolder({ folder_name: name })
      setNewName('')
      setIsCreating(false)
    } catch (e) {
      alert(e.message || 'Could not create folder')
    } finally {
      setBusy(false)
    }
  }

  const startRename = (folder) => {
    renameHandledRef.current = false   
    setRenamingId(folder._id)
    setRenameValue(folder.folder_name || folder.name || '')
    setMenuOpenId(null)
  }

  const commitRename = async (folder) => {
    if (renameHandledRef.current) return
    renameHandledRef.current = true

    const name = renameValue.trim()
    setRenamingId(null)
    if (!name || name === (folder.folder_name || folder.name)) return
    try {
      await renameFolder(folder._id, name)
    } catch (e) {
      alert(e.message || 'Could not rename folder')
    }
  }

  const cancelRename = () => {
    renameHandledRef.current = true
    setRenamingId(null)
  }
  const handleDelete = async (folder) => {
    setConfirmDeleteId(null)
    try {
      await deleteFolder(folder._id)
      if (activeFolderId === folder._id) onSelectFolder?.(UNSORTED_ID)
    } catch (e) {
      alert(e.message || 'Could not remove folder')
    }
  }

  return (
    <div ref={containerRef}>
      <div className="sb-label-row">
        <span className="sb-label">Folders</span>
        <button
          className="sb-folder-add"
          onClick={() => { setIsCreating(v => !v); setNewName('') }}
          aria-label="New folder"
          title="New folder"
        >
          <Plus size={14} strokeWidth={2.5} />
        </button>
      </div>

      {isCreating && (
        <div className="sb-folder-create">
          <input
            autoFocus
            value={newName}
            placeholder="Folder name"
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCreate()
              if (e.key === 'Escape') { setIsCreating(false); setNewName('') }
            }}
          />
          <div className="sb-folder-create-actions">
            <button className="sb-folder-btn ghost" onClick={() => { setIsCreating(false); setNewName('') }}>
              Cancel
            </button>
            <button className="sb-folder-btn primary" disabled={!newName.trim() || busy} onClick={handleCreate}>
              {busy ? 'Creating…' : 'Create'}
            </button>
          </div>
        </div>
      )}

      <button
        className={`sb-link sb-folder-link${(activeFolderId === UNSORTED_ID || !activeFolderId) ? ' active' : ''}`}
        onClick={() => onSelectFolder?.(UNSORTED_ID)}
      >
        <Folder className="sb-icon" strokeWidth={1.5} />
        Unsorted
      </button>

      {loading && <div className="sb-folder-empty">Loading folders…</div>}
      {error && <div className="sb-folder-empty error">{error}</div>}
      {!loading && !error && folders.length === 0 && (
        <div className="sb-folder-empty">No folders yet</div>
      )}

      {folders.map((folder) => (
        <div key={folder._id} className="sb-folder-row">
          {renamingId === folder._id ? (
            <input
              autoFocus
              className="sb-folder-rename-input"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitRename(folder)
                if (e.key === 'Escape') cancelRename()  
              }}
              onBlur={() => commitRename(folder)}
            />
          ) : (
            <button
              className={`sb-link sb-folder-link${activeFolderId === folder._id ? ' active' : ''}`}
              onClick={() => onSelectFolder?.(folder._id)}
            >
              <Folder className="sb-icon" strokeWidth={1.5} />
              <span className="sb-folder-name">{folder.folder_name || folder.name}</span>
            </button>
          )}

          {folder.role !== 'viewer' && renamingId !== folder._id && (
            <div className="sb-folder-menu-wrap">
              <button
                className="sb-folder-more"
                onClick={() => setMenuOpenId(menuOpenId === folder._id ? null : folder._id)}
                aria-label="Folder options"
              >
                <MoreVertical size={15} />
              </button>
              {menuOpenId === folder._id && (
                <div className="sb-folder-menu">
                  <button onClick={() => startRename(folder)}>
                    <Pencil size={13} /> Rename
                  </button>
                  <button className="danger" onClick={() => { setConfirmDeleteId(folder._id); setMenuOpenId(null) }}>
                    <Trash2 size={13} /> Remove folder
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      ))}

      {confirmDeleteId && (
        <div className="sb-folder-confirm-overlay" onClick={() => setConfirmDeleteId(null)}>
          <div className="sb-folder-confirm" onClick={(e) => e.stopPropagation()}>
            <div className="sb-folder-confirm-title">Remove this folder?</div>
            <p>Cases inside it won't be deleted — they'll move back to Unsorted.</p>
            <div className="sb-folder-confirm-actions">
              <button className="sb-folder-btn ghost" onClick={() => setConfirmDeleteId(null)}>Cancel</button>
              <button
                className="sb-folder-btn danger"
                onClick={() => handleDelete(folders.find(f => f._id === confirmDeleteId))}
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
