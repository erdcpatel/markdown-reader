import React, { useState, useEffect } from 'react';
import {
  ChevronRight,
  ChevronDown,
  FileText,
  Folder,
  FolderOpen,
  Search,
  X,
  RefreshCw,
  Hash,
  PanelLeftClose,
  FilePlus,
  FolderPlus,
  Pencil,
  Trash2,
  Check,
} from 'lucide-react';
import { HighlightedText } from '../utils/highlight';

const FileItem = ({
  item,
  level,
  activePath,
  onSelect,
  onRenameEntry,
  onRequestDelete,
}) => {
  const [isOpen, setIsOpen] = useState(level < 1);
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState(item.name);
  const isDir = item.type === 'directory';
  const isActive = !isDir && item.path === activePath;
  const paddingLeft = `${level * 14 + 12}px`;

  const handleClick = (e) => {
    e.stopPropagation();
    if (isRenaming) return;
    if (isDir) {
      setIsOpen((prev) => !prev);
    } else {
      onSelect(item);
    }
  };

  const commitRename = async (e) => {
    if (e) e.stopPropagation();
    const trimmed = renameValue.trim();
    setIsRenaming(false);
    if (!trimmed || trimmed === item.name) {
      setRenameValue(item.name);
      return;
    }
    await onRenameEntry(item, trimmed);
  };

  return (
    <div>
      <div
        className={`w-full flex items-center py-1.5 pr-1.5 text-left text-[13px] rounded-md transition-colors group cursor-pointer ${
          isActive
            ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 font-medium'
            : isDir
            ? 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 font-medium'
            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
        }`}
        style={{ paddingLeft }}
        onClick={handleClick}
      >
        <span className="mr-1.5 w-4 flex items-center justify-center shrink-0 text-slate-400">
          {isDir ? (
            isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />
          ) : null}
        </span>
        <span className="mr-2 shrink-0">
          {isDir ? (
            isOpen ? (
              <FolderOpen size={15} className="text-blue-500 dark:text-blue-400" />
            ) : (
              <Folder size={15} className="text-slate-400 dark:text-slate-500" />
            )
          ) : (
            <FileText
              size={14}
              className={
                isActive
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-slate-400 dark:text-slate-500 group-hover:text-slate-600 dark:group-hover:text-slate-300'
              }
            />
          )}
        </span>

        {isRenaming ? (
          <div className="flex items-center gap-1 flex-1 min-w-0" onClick={(e) => e.stopPropagation()}>
            <input
              type="text"
              autoFocus
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitRename(e);
                if (e.key === 'Escape') {
                  setRenameValue(item.name);
                  setIsRenaming(false);
                }
              }}
              onBlur={commitRename}
              className="flex-1 min-w-0 px-1.5 py-0.5 text-xs rounded bg-white dark:bg-slate-950 border border-blue-500 text-slate-900 dark:text-slate-100 focus:outline-none"
            />
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={commitRename}
              className="p-0.5 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 rounded"
              aria-label="Confirm rename"
            >
              <Check size={13} />
            </button>
          </div>
        ) : (
          <>
            <span className="truncate flex-1">{item.name}</span>
            <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 ml-1">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setRenameValue(item.name);
                  setIsRenaming(true);
                }}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700 rounded"
                title="Rename"
                aria-label={`Rename ${item.name}`}
              >
                <Pencil size={12} />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRequestDelete(item);
                }}
                className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 rounded"
                title="Delete"
                aria-label={`Delete ${item.name}`}
              >
                <Trash2 size={12} />
              </button>
            </div>
          </>
        )}
      </div>

      {isDir && isOpen && item.children && (
        <div>
          {item.children.map((child) => (
            <FileItem
              key={child.path}
              item={child}
              level={level + 1}
              activePath={activePath}
              onSelect={onSelect}
              onRenameEntry={onRenameEntry}
              onRequestDelete={onRequestDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default function Sidebar({
  data,
  activePath,
  onSelectFile,
  onSearch,
  onCollapse,
  searchStatus,
  onReindex,
  isReindexing,
  onCreateEntry,
  onRenameEntry,
  onDeleteEntry,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [createMode, setCreateMode] = useState(null); // "file" | "directory" | null
  const [createPath, setCreatePath] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    let cancelled = false;
    const delayDebounceFn = setTimeout(async () => {
      setIsSearching(true);
      try {
        const response = await onSearch(trimmed);
        if (!cancelled) {
          setSearchResults(Array.isArray(response) ? response : []);
        }
      } catch (error) {
        console.error('Search error:', error);
        if (!cancelled) setSearchResults([]);
      } finally {
        if (!cancelled) setIsSearching(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(delayDebounceFn);
    };
  }, [searchQuery, onSearch]);

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    const trimmed = createPath.trim();
    if (!trimmed || !createMode) return;
    const ok = await onCreateEntry(trimmed, createMode);
    if (ok) {
      setCreateMode(null);
      setCreatePath('');
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    await onDeleteEntry(pendingDelete);
    setPendingDelete(null);
  };

  if (!data) {
    return (
      <div className="h-full bg-slate-50 dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex items-center justify-center no-print">
        <div className="text-center p-4">
          <div className="animate-spin rounded-full h-6 w-6 border-2 border-slate-300 border-t-blue-500 mx-auto mb-2" />
          <p className="text-xs text-slate-500 dark:text-slate-400">Loading files...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-slate-50/70 dark:bg-slate-900/95 border-r border-slate-200 dark:border-slate-800 overflow-hidden no-print">
      {/* Explorer Header */}
      <div className="px-3 pt-3 pb-2.5 border-b border-slate-200/80 dark:border-slate-800 space-y-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2 px-1">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Explorer
          </h3>
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => {
                setCreateMode('file');
                setCreatePath('');
              }}
              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded transition-colors"
              title="New markdown file"
              aria-label="New markdown file"
            >
              <FilePlus size={14} />
            </button>
            <button
              type="button"
              onClick={() => {
                setCreateMode('directory');
                setCreatePath('');
              }}
              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded transition-colors"
              title="New folder"
              aria-label="New folder"
            >
              <FolderPlus size={14} />
            </button>
            <button
              type="button"
              onClick={onCollapse}
              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded transition-colors"
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose size={15} />
            </button>
          </div>
        </div>

        {/* Inline New File / Folder Form */}
        {createMode && (
          <form onSubmit={handleCreateSubmit} className="flex items-center gap-1">
            <input
              type="text"
              autoFocus
              value={createPath}
              onChange={(e) => setCreatePath(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setCreateMode(null);
                  setCreatePath('');
                }
              }}
              placeholder={createMode === 'file' ? 'guides/new-doc.md' : 'new-folder'}
              className="flex-1 min-w-0 bg-white dark:bg-slate-950 border border-blue-500 rounded-md px-2 py-1 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              className="p-1 bg-blue-600 hover:bg-blue-700 text-white rounded-md"
              aria-label="Create"
            >
              <Check size={13} />
            </button>
            <button
              type="button"
              onClick={() => {
                setCreateMode(null);
                setCreatePath('');
              }}
              className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-md"
              aria-label="Cancel"
            >
              <X size={13} />
            </button>
          </form>
        )}

        {/* Inline Sidebar Search */}
        <div className="relative">
          <Search
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            size={13}
          />
          <input
            type="text"
            placeholder="Filter docs..."
            className="w-full bg-white dark:bg-slate-950/70 border border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-100 placeholder-slate-400 rounded-lg py-1.5 pl-8 pr-7 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 transition-all"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              aria-label="Clear filter"
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Tree or Search Results */}
      <div className="flex-1 overflow-y-auto px-2 py-2">
        {searchQuery.trim().length >= 2 ? (
          <div>
            <div className="px-2 py-1.5 text-[10.5px] font-semibold text-slate-400 uppercase tracking-wider flex justify-between items-center">
              <span>Results ({searchResults.length})</span>
              {isSearching && <span className="animate-pulse normal-case">Searching...</span>}
            </div>
            {searchResults.length > 0 ? (
              <div className="space-y-1 mt-1">
                {searchResults.map((result, idx) => (
                  <button
                    key={`${result.path}-${idx}`}
                    onClick={() =>
                      onSelectFile(
                        { path: result.path, name: result.name },
                        {
                          query: searchQuery.trim(),
                          highlights: result.highlights,
                          line: result.line,
                          heading: result.heading,
                          snippet: result.snippet,
                        }
                      )
                    }
                    className="w-full text-left p-2.5 rounded-lg bg-white/70 dark:bg-slate-800/40 hover:bg-blue-50 dark:hover:bg-blue-500/15 border border-slate-200/70 dark:border-slate-800 hover:border-blue-200 dark:hover:border-blue-500/30 transition-all group"
                  >
                    <div className="flex items-center gap-1.5 mb-1 min-w-0">
                      <FileText size={13} className="text-blue-500 shrink-0" />
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {result.name}
                      </span>
                      {result.line != null && (
                        <span className="text-[10px] font-mono text-slate-400 ml-auto shrink-0">
                          L{result.line}
                        </span>
                      )}
                    </div>
                    {result.heading && (
                      <div className="flex items-center gap-1 text-[10px] text-slate-400 mb-1 pl-4 truncate">
                        <Hash size={10} className="shrink-0" />
                        <span className="truncate">{result.heading}</span>
                      </div>
                    )}
                    <div className="text-[11.5px] text-slate-600 dark:text-slate-300 line-clamp-2 pl-4 leading-relaxed">
                      <HighlightedText text={result.snippet} terms={result.highlights} />
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              !isSearching && (
                <div className="px-4 py-8 text-center text-slate-400">
                  <Search className="mx-auto mb-2 opacity-40" size={26} />
                  <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    No results found
                  </p>
                  <p className="text-[11px] mt-0.5">Try a different keyword</p>
                </div>
              )
            )}
          </div>
        ) : data.length > 0 ? (
          <div className="space-y-0.5">
            {data.map((item) => (
              <FileItem
                key={item.path}
                item={item}
                level={0}
                activePath={activePath}
                onSelect={(file) => onSelectFile(file)}
                onRenameEntry={onRenameEntry}
                onRequestDelete={setPendingDelete}
              />
            ))}
          </div>
        ) : (
          <div className="px-4 py-10 text-center">
            <FileText className="mx-auto mb-2 text-slate-300 dark:text-slate-600" size={28} />
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
              No markdown files found
            </p>
            <p className="text-[11px] text-slate-400 mt-1">
              Click + above to create your first doc
            </p>
          </div>
        )}
      </div>

      {/* Footer status & reindex button */}
      <div className="px-3 py-2 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
              searchStatus?.fts5_available ? 'bg-emerald-500' : 'bg-amber-400'
            }`}
          />
          <span className="truncate">
            {searchStatus?.fts5_available
              ? `FTS5 · ${searchStatus.indexed_files} indexed${searchStatus.watcher_active ? ' · Live' : ''}`
              : 'Live file scan'}
          </span>
        </div>
        {searchStatus?.fts5_available && onReindex && (
          <button
            type="button"
            onClick={onReindex}
            disabled={isReindexing}
            className="p-1 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded transition-colors disabled:opacity-50"
            title="Rebuild search index"
            aria-label="Rebuild search index"
          >
            <RefreshCw size={12} className={isReindexing ? 'animate-spin' : ''} />
          </button>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-sm"
          onClick={() => setPendingDelete(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1">
              Delete {pendingDelete.type === 'directory' ? 'folder' : 'file'}?
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 leading-relaxed">
              This will permanently remove{' '}
              <span className="font-mono text-slate-800 dark:text-slate-200 font-medium">
                {pendingDelete.name}
              </span>
              {pendingDelete.type === 'directory' ? ' and all its contents' : ''} from disk.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-red-600 hover:bg-red-700 text-white"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
