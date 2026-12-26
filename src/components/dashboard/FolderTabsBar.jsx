import { UNSORTED_ID } from '../../hooks/useFolders'

/**
 * Horizontal folder bar (Gmail's Primary/Promotions/Updates row) that sits
 * above the patents/cases grid. "Unsorted" is always first and always
 * present, matching FoldersNav in the sidebar.
 *
 * Usage inside DashboardPage.jsx, right above the patents grid:
 *   <FolderTabsBar
 *     folders={folders}
 *     activeFolderId={activeFolderId}
 *     onSelectFolder={setActiveFolderId}
 *     counts={bucketCasesByFolder(mappedPatents, folders)}
 *   />
 */
export default function FolderTabsBar({ folders, activeFolderId, onSelectFolder, counts }) {
  const tabs = [{ _id: UNSORTED_ID, folder_name: 'Unsorted' }, ...folders]

  return (
    <div className="folder-tabs">
      {tabs.map((f) => {
        const isActive = activeFolderId === f._id || (!activeFolderId && f._id === UNSORTED_ID)
        const raw = counts?.[f._id]
        const count = Array.isArray(raw) ? raw.length : (Number(raw) || 0)
        return (
          <button
            key={f._id}
            className={`folder-tab${isActive ? ' active' : ''}`}
            onClick={() => onSelectFolder?.(f._id)}
          >
            <span className="folder-tab-name">{f.folder_name || f.name}</span>
            <span className="folder-tab-count">{count}</span>
          </button>
        )
      })}

    </div>
  )
}
