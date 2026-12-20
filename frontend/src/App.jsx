import { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import { Toaster, toast } from 'sonner';
import {
  Edit3,
  Eye,
  Save,
  BookMarked,
  PanelLeftOpen,
  Search,
  Sun,
  Moon,
  FolderCog,
  Folder,
  FolderOpen,
  X,
  Check,
  Sparkles,
  Keyboard,
} from 'lucide-react';
import Sidebar from './components/Sidebar';
import TabBar from './components/TabBar';
import CodeEditor from './components/Editor';
import Preview from './components/Preview';
import CommandPalette from './components/CommandPalette';

import './index.css';

const STORAGE_KEYS = {
  docsRoot: 'docsRoot',
  workspaces: 'mdReader.workspaces',
  theme: 'theme',
  openTabs: 'mdReader.openTabs',
  activeTab: 'mdReader.activeTab',
  recentFiles: 'mdReader.recentFiles',
};

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function App() {
  const [tree, setTree] = useState([]);
  const [docsRoot, setDocsRoot] = useState(() => localStorage.getItem(STORAGE_KEYS.docsRoot) || '');
  const [docsRootInput, setDocsRootInput] = useState('');
  const [workspaces, setWorkspaces] = useState(() => loadJson(STORAGE_KEYS.workspaces, []));
  const [workspaceSearch, setWorkspaceSearch] = useState('');
  const [showRootPopover, setShowRootPopover] = useState(false);
  const [isPickingFolder, setIsPickingFolder] = useState(false);
  const [tabs, setTabs] = useState([]);
  const [activeTabId, setActiveTabId] = useState(null);
  const [recentFiles, setRecentFiles] = useState(() => loadJson(STORAGE_KEYS.recentFiles, []));
  const [pendingSearchMatch, setPendingSearchMatch] = useState(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [searchStatus, setSearchStatus] = useState(null);
  const [isReindexing, setIsReindexing] = useState(false);
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.theme);
    if (saved) return saved === 'dark';
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches || false;
  });

  const popoverRef = useRef(null);
  const tabsRef = useRef(tabs);
  const sessionRestoredRef = useRef(false);
  tabsRef.current = tabs;

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    localStorage.setItem(STORAGE_KEYS.theme, isDark ? 'dark' : 'light');
  }, [isDark]);

  // Persist open tabs & active tab
  useEffect(() => {
    if (!sessionRestoredRef.current) return;
    localStorage.setItem(STORAGE_KEYS.openTabs, JSON.stringify(tabs.map((t) => t.path)));
    if (activeTabId) localStorage.setItem(STORAGE_KEYS.activeTab, activeTabId);
    else localStorage.removeItem(STORAGE_KEYS.activeTab);
  }, [tabs, activeTabId]);

  const recordRecent = useCallback((fileMeta) => {
    setRecentFiles((prev) => {
      const next = [
        {
          path: fileMeta.path,
          name: fileMeta.name,
          relative_path: fileMeta.relative_path || fileMeta.name,
        },
        ...prev.filter((f) => f.path !== fileMeta.path),
      ].slice(0, 10);
      localStorage.setItem(STORAGE_KEYS.recentFiles, JSON.stringify(next));
      return next;
    });
  }, []);

  const fetchStatus = useCallback(async () => {
    try {
      const res = await axios.get('/api/status');
      setSearchStatus(res.data);
    } catch {
      setSearchStatus(null);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  const fetchTree = useCallback(async () => {
    try {
      const params = docsRoot ? { path: docsRoot } : {};
      const res = await axios.get('/api/tree', { params });
      setTree(res.data);
    } catch (e) {
      console.error('Failed to fetch tree', e);
      toast.error(e.response?.data?.detail || 'Failed to load docs directory');
    }
  }, [docsRoot]);

  useEffect(() => {
    fetchTree();
  }, [fetchTree]);

  // Restore previously open tabs once on mount
  useEffect(() => {
    const savedPaths = loadJson(STORAGE_KEYS.openTabs, []);
    const savedActive = localStorage.getItem(STORAGE_KEYS.activeTab);
    if (!Array.isArray(savedPaths) || savedPaths.length === 0) {
      sessionRestoredRef.current = true;
      return;
    }

    let cancelled = false;
    (async () => {
      const loaded = [];
      for (const p of savedPaths) {
        try {
          const res = await axios.get('/api/file', { params: { path: p } });
          loaded.push({
            name: res.data.name,
            path: res.data.path,
            relative_path: res.data.relative_path,
            word_count: res.data.word_count,
            reading_time_min: res.data.reading_time_min,
            modified_at: res.data.modified_at,
            content: res.data.content,
            originalContent: res.data.content,
          });
        } catch {
          // File may have been moved or deleted since last session
        }
      }
      if (!cancelled) {
        if (loaded.length > 0) {
          setTabs(loaded);
          const nextActive = loaded.some((t) => t.path === savedActive)
            ? savedActive
            : loaded[0].path;
          setActiveTabId(nextActive);
        }
        sessionRestoredRef.current = true;
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Live SSE sync for external file changes (VS Code, Finder, Explorer, git pull)
  useEffect(() => {
    const source = new EventSource('/api/events');

    source.onmessage = async (event) => {
      let payload;
      try {
        payload = JSON.parse(event.data);
      } catch {
        return;
      }
      if (!payload || payload.type === 'connected') return;

      fetchTree();
      fetchStatus();

      if (payload.type === 'file_changed' && payload.path) {
        const openTab = tabsRef.current.find((t) => t.path === payload.path);
        if (openTab) {
          const isTabDirty = openTab.content !== openTab.originalContent;
          if (isTabDirty) {
            toast.warning(`${openTab.name} was modified externally on disk`);
          } else {
            try {
              const res = await axios.get('/api/file', { params: { path: payload.path } });
              if (res.data.content !== openTab.content) {
                setTabs((prev) =>
                  prev.map((t) =>
                    t.path === payload.path
                      ? {
                          ...t,
                          content: res.data.content,
                          originalContent: res.data.content,
                          word_count: res.data.word_count,
                          reading_time_min: res.data.reading_time_min,
                          modified_at: res.data.modified_at,
                        }
                      : t
                  )
                );
              }
            } catch {
              // Ignore transient read errors
            }
          }
        }
      } else if (payload.type === 'file_deleted' && payload.path) {
        setTabs((prev) => prev.filter((t) => t.path !== payload.path));
        setActiveTabId((curr) => (curr === payload.path ? null : curr));
      }
    };

    source.onerror = () => {
      // EventSource automatically reconnects
    };

    return () => source.close();
  }, [fetchTree, fetchStatus]);

  // Close root popover on outside click
  useEffect(() => {
    if (!showRootPopover) return;
    const handleClick = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setShowRootPopover(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [showRootPopover]);

  const openFile = useCallback(
    async (fileItem, searchMatch = null) => {
      const existing = tabsRef.current.find((t) => t.path === fileItem.path);
      if (existing) {
        setActiveTabId(existing.path);
        recordRecent(existing);
        if (searchMatch) {
          setPendingSearchMatch({ ...searchMatch, path: existing.path, ts: Date.now() });
        }
        return;
      }

      try {
        const res = await axios.get('/api/file', { params: { path: fileItem.path } });
        const newTab = {
          name: res.data.name || fileItem.name,
          path: res.data.path || fileItem.path,
          relative_path: res.data.relative_path || fileItem.relative_path || fileItem.name,
          word_count: res.data.word_count,
          reading_time_min: res.data.reading_time_min,
          modified_at: res.data.modified_at,
          content: res.data.content,
          originalContent: res.data.content,
        };

        setTabs((prev) => {
          if (prev.find((t) => t.path === newTab.path)) return prev;
          return [...prev, newTab];
        });
        setActiveTabId(newTab.path);
        setIsEditMode(false);
        recordRecent(newTab);

        if (searchMatch) {
          setPendingSearchMatch({ ...searchMatch, path: newTab.path, ts: Date.now() });
        }
      } catch (e) {
        console.error('Failed to open file', e);
        toast.error(e.response?.data?.detail || 'Failed to open file');
      }
    },
    [recordRecent]
  );

  const handleOpenRelativeFile = useCallback(
    (relativePath, hash = '') => {
      const matchInfo = hash ? { heading: hash.replace(/-/g, ' '), highlights: [] } : null;
      openFile({ path: relativePath, name: relativePath.split('/').pop(), relative_path: relativePath }, matchInfo);
    },
    [openFile]
  );

  const closeTab = (path) => {
    const newTabs = tabs.filter((t) => t.path !== path);
    setTabs(newTabs);
    if (activeTabId === path) {
      setActiveTabId(newTabs.length > 0 ? newTabs[newTabs.length - 1].path : null);
      setIsEditMode(false);
    }
  };

  const updateContent = (newContent) => {
    setTabs((prev) =>
      prev.map((t) => (t.path === activeTabId ? { ...t, content: newContent } : t))
    );
  };

  const saveFile = useCallback(async () => {
    const tab = tabs.find((t) => t.path === activeTabId);
    if (!tab) return;
    try {
      const res = await axios.post('/api/file', { path: tab.path, content: tab.content });
      setTabs((prev) =>
        prev.map((t) =>
          t.path === activeTabId
            ? {
                ...t,
                originalContent: t.content,
                word_count: res.data.word_count ?? t.word_count,
                reading_time_min: res.data.reading_time_min ?? t.reading_time_min,
              }
            : t
        )
      );
      toast.success(`Saved ${tab.name}`);
      fetchStatus();
    } catch (e) {
      toast.error('Failed to save: ' + (e.response?.data?.detail || e.message));
    }
  }, [tabs, activeTabId, fetchStatus]);

  const handleCreateEntry = useCallback(
    async (relPath, type) => {
      try {
        const res = await axios.post('/api/create', { path: relPath, type });
        await fetchTree();
        fetchStatus();
        if (type === 'file') {
          const newTab = {
            name: res.data.name,
            path: res.data.path,
            relative_path: res.data.relative_path,
            word_count: res.data.word_count,
            reading_time_min: res.data.reading_time_min,
            modified_at: res.data.modified_at,
            content: res.data.content,
            originalContent: res.data.content,
          };
          setTabs((prev) => [...prev.filter((t) => t.path !== newTab.path), newTab]);
          setActiveTabId(newTab.path);
          setIsEditMode(true);
          recordRecent(newTab);
          toast.success(`Created ${res.data.name}`);
        } else {
          toast.success(`Created folder ${res.data.name}`);
        }
        return true;
      } catch (e) {
        toast.error(e.response?.data?.detail || 'Failed to create entry');
        return false;
      }
    },
    [fetchTree, fetchStatus, recordRecent]
  );

  const handleRenameEntry = useCallback(
    async (item, newName) => {
      try {
        const res = await axios.post('/api/rename', { old_path: item.path, new_name: newName });
        await fetchTree();
        fetchStatus();
        if (item.type === 'file') {
          setTabs((prev) =>
            prev.map((t) =>
              t.path === item.path
                ? {
                    ...t,
                    path: res.data.new_path,
                    name: res.data.name,
                    relative_path: res.data.relative_path,
                  }
                : t
            )
          );
          if (activeTabId === item.path) {
            setActiveTabId(res.data.new_path);
          }
          setRecentFiles((prev) => {
            const next = prev.map((f) =>
              f.path === item.path
                ? { ...f, path: res.data.new_path, name: res.data.name, relative_path: res.data.relative_path }
                : f
            );
            localStorage.setItem(STORAGE_KEYS.recentFiles, JSON.stringify(next));
            return next;
          });
        }
        toast.success(`Renamed to ${res.data.name}`);
      } catch (e) {
        toast.error(e.response?.data?.detail || 'Failed to rename entry');
      }
    },
    [fetchTree, fetchStatus, activeTabId]
  );

  const handleDeleteEntry = useCallback(
    async (item) => {
      try {
        await axios.delete('/api/file', { params: { path: item.path } });
        await fetchTree();
        fetchStatus();
        setTabs((prev) => {
          const remaining = prev.filter((t) =>
            item.type === 'directory' ? !t.path.startsWith(item.path) : t.path !== item.path
          );
          if (remaining.length !== prev.length && activeTabId && !remaining.some((t) => t.path === activeTabId)) {
            setActiveTabId(remaining.length > 0 ? remaining[remaining.length - 1].path : null);
            setIsEditMode(false);
          }
          return remaining;
        });
        setRecentFiles((prev) => {
          const next = prev.filter((f) =>
            item.type === 'directory' ? !f.path.startsWith(item.path) : f.path !== item.path
          );
          localStorage.setItem(STORAGE_KEYS.recentFiles, JSON.stringify(next));
          return next;
        });
        toast.success(`Deleted ${item.name}`);
      } catch (e) {
        toast.error(e.response?.data?.detail || 'Failed to delete entry');
      }
    },
    [fetchTree, fetchStatus, activeTabId]
  );

  const handleSearch = useCallback(
    async (query) => {
      try {
        const params = { q: query };
        if (docsRoot) params.path = docsRoot;
        const response = await axios.get('/api/search', { params });
        return response.data;
      } catch (error) {
        console.error('Search API error:', error);
        return [];
      }
    },
    [docsRoot]
  );

  const handleReindex = useCallback(async () => {
    setIsReindexing(true);
    try {
      const res = await axios.post('/api/reindex');
      toast.success(`Search index updated (${res.data.indexed_files ?? 0} files)`);
      fetchStatus();
    } catch {
      toast.error('Failed to rebuild search index');
    } finally {
      setIsReindexing(false);
    }
  }, [fetchStatus]);

  // Global keyboard shortcuts: Cmd/Ctrl+K (search), Cmd/Ctrl+S (save), Cmd/Ctrl+E (edit toggle)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsPaletteOpen((prev) => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        if (activeTabId && isEditMode) {
          e.preventDefault();
          saveFile();
        }
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'e') {
        if (activeTabId) {
          e.preventDefault();
          setIsEditMode((prev) => !prev);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTabId, isEditMode, saveFile]);

  const switchWorkspace = useCallback(
    async (folderPath) => {
      const target = (folderPath || '').trim();
      if (!target) return;
      try {
        const res = await axios.post('/api/workspace', { path: target });
        const canonical = res.data.docs_root;
        setDocsRoot('');
        localStorage.removeItem(STORAGE_KEYS.docsRoot);
        setTabs([]);
        setActiveTabId(null);
        setIsEditMode(false);
        setPendingSearchMatch(null);
        setDocsRootInput('');
        setWorkspaceSearch('');
        setShowRootPopover(false);

        setWorkspaces((prev) => {
          const next = [canonical, ...prev.filter((w) => w !== canonical)].slice(0, 50);
          localStorage.setItem(STORAGE_KEYS.workspaces, JSON.stringify(next));
          return next;
        });

        await fetchTree();
        await fetchStatus();
        const folderName = canonical.split(/[\\/]/).filter(Boolean).pop() || canonical;
        toast.success(`Switched workspace to ${folderName}`);
      } catch (e) {
        const msg = e.response?.data?.detail || 'Failed to switch workspace folder';
        if (e.response?.status === 404 && workspaces.includes(target)) {
          toast.error(msg, {
            action: {
              label: 'Remove',
              onClick: () => removeWorkspace(target),
            },
          });
        } else {
          toast.error(msg);
        }
      }
    },
    [fetchTree, fetchStatus, workspaces]
  );

  const handlePickWorkspace = useCallback(async () => {
    setIsPickingFolder(true);
    try {
      const res = await axios.post('/api/workspace/pick');
      if (res.data?.status === 'selected' && res.data?.path) {
        await switchWorkspace(res.data.path);
      }
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Could not open folder picker');
    } finally {
      setIsPickingFolder(false);
    }
  }, [switchWorkspace]);

  const removeWorkspace = (folderPath) => {
    setWorkspaces((prev) => {
      const next = prev.filter((w) => w !== folderPath);
      localStorage.setItem(STORAGE_KEYS.workspaces, JSON.stringify(next));
      return next;
    });
    const folderName = folderPath.split(/[\\/]/).filter(Boolean).pop() || folderPath;
    toast.success(`Removed ${folderName} from saved workspaces`);
  };

  const clearInactiveWorkspaces = () => {
    const activeRoot = searchStatus?.docs_root;
    setWorkspaces((prev) => {
      const next = activeRoot && prev.includes(activeRoot) ? [activeRoot] : [];
      localStorage.setItem(STORAGE_KEYS.workspaces, JSON.stringify(next));
      return next;
    });
    setWorkspaceSearch('');
    toast.success('Cleared inactive workspaces');
  };

  // Seed current backend docs_root into saved workspaces list once loaded
  useEffect(() => {
    const activeRoot = searchStatus?.docs_root;
    if (!activeRoot) return;
    setWorkspaces((prev) => {
      if (prev.includes(activeRoot)) return prev;
      const next = [activeRoot, ...prev].slice(0, 50);
      localStorage.setItem(STORAGE_KEYS.workspaces, JSON.stringify(next));
      return next;
    });
  }, [searchStatus?.docs_root]);

  const activeTab = tabs.find((t) => t.path === activeTabId);
  const isDirty = Boolean(activeTab && activeTab.content !== activeTab.originalContent);
  const activeSearchMatch =
    pendingSearchMatch && activeTab && pendingSearchMatch.path === activeTab.path
      ? pendingSearchMatch
      : null;

  return (
    <div className="h-screen w-screen flex flex-col bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <Toaster position="bottom-right" richColors theme={isDark ? 'dark' : 'light'} />

      {/* Modern Unified Top Header */}
      <header className="h-14 shrink-0 bg-white/90 dark:bg-slate-900/90 backdrop-blur border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-4 gap-4 z-30 no-print">
        <div className="flex items-center gap-2.5 min-w-0">
          {isSidebarCollapsed && (
            <button
              onClick={() => setIsSidebarCollapsed(false)}
              className="p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              title="Show sidebar"
              aria-label="Show sidebar"
            >
              <PanelLeftOpen size={18} />
            </button>
          )}
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-sm shrink-0">
            <BookMarked className="text-white" size={16} />
          </div>
          <div className="hidden sm:block leading-tight">
            <h1 className="font-semibold text-sm text-slate-900 dark:text-slate-100 tracking-tight">
              Markdown Reader
            </h1>
            <p className="text-[11px] text-slate-400">Docs Viewer &amp; Editor</p>
          </div>
        </div>

        {/* Center Cmd+K Search Trigger */}
        <button
          onClick={() => setIsPaletteOpen(true)}
          className="flex-1 max-w-md flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-slate-100/90 dark:bg-slate-800/80 hover:bg-slate-200/70 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 text-slate-500 dark:text-slate-400 text-xs transition-all"
        >
          <Search size={14} className="shrink-0" />
          <span className="truncate flex-1 text-left">Search documentation...</span>
          <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-500 dark:text-slate-400 shadow-sm">
            ⌘K
          </kbd>
        </button>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="relative" ref={popoverRef}>
            <button
              onClick={() => setShowRootPopover((prev) => !prev)}
              className={`p-2 rounded-lg transition-colors ${
                showRootPopover || docsRoot
                  ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              title="Configure docs root"
              aria-label="Configure docs root"
            >
              <FolderCog size={17} />
            </button>
            {showRootPopover && (
              <div className="absolute right-0 mt-2 w-96 p-3.5 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 z-40">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Switch Workspace Folder
                  </label>
                  <button
                    type="button"
                    onClick={handlePickWorkspace}
                    disabled={isPickingFolder}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors disabled:opacity-50"
                    title="Open Finder / Explorer folder picker"
                  >
                    <FolderOpen size={12} />
                    {isPickingFolder ? 'Opening...' : 'Browse...'}
                  </button>
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    placeholder="Absolute folder path (e.g. ~/notes or C:\docs)"
                    value={docsRootInput}
                    onChange={(e) => setDocsRootInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && switchWorkspace(docsRootInput)}
                    className="flex-1 text-xs rounded-lg px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                  />
                  <button
                    onClick={() => switchWorkspace(docsRootInput)}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-medium transition-colors"
                  >
                    Open
                  </button>
                </div>

                {workspaces.length > 0 && (() => {
                  const wsQuery = workspaceSearch.trim().toLowerCase();
                  const basenameCounts = new Map();
                  for (const w of workspaces) {
                    const base = w.split(/[\\/]/).filter(Boolean).pop() || w;
                    basenameCounts.set(base, (basenameCounts.get(base) || 0) + 1);
                  }
                  const filteredWorkspaces = wsQuery
                    ? workspaces.filter((ws) => ws.toLowerCase().includes(wsQuery))
                    : workspaces;
                  const hasInactive = workspaces.some((ws) => ws !== searchStatus?.docs_root);

                  return (
                    <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                          Saved Workspaces ({workspaces.length})
                        </span>
                        {hasInactive && (
                          <button
                            type="button"
                            onClick={clearInactiveWorkspaces}
                            className="text-[10.5px] font-medium text-slate-400 hover:text-red-500 dark:hover:text-red-400 transition-colors"
                            title="Remove all saved workspaces except the active one"
                          >
                            Clear inactive
                          </button>
                        )}
                      </div>

                      {workspaces.length > 1 && (
                        <div className="relative mb-2">
                          <Search
                            size={12}
                            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                          />
                          <input
                            type="text"
                            placeholder="Filter workspaces..."
                            value={workspaceSearch}
                            onChange={(e) => setWorkspaceSearch(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && filteredWorkspaces.length > 0) {
                                switchWorkspace(filteredWorkspaces[0]);
                              } else if (e.key === 'Escape') {
                                setWorkspaceSearch('');
                                setShowRootPopover(false);
                              }
                            }}
                            className="w-full text-xs rounded-lg pl-7 pr-7 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                          />
                          {workspaceSearch && (
                            <button
                              type="button"
                              onClick={() => setWorkspaceSearch('')}
                              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                              aria-label="Clear workspace filter"
                            >
                              <X size={12} />
                            </button>
                          )}
                        </div>
                      )}

                      <div className="space-y-1 max-h-56 overflow-y-auto">
                        {filteredWorkspaces.length > 0 ? (
                          filteredWorkspaces.map((ws) => {
                            const isActive = ws === searchStatus?.docs_root;
                            const parts = ws.split(/[\\/]/).filter(Boolean);
                            const base = parts.pop() || ws;
                            const parent = parts.pop();
                            const label =
                              (basenameCounts.get(base) || 0) > 1 && parent
                                ? `${base} · ${parent}`
                                : base;
                            return (
                              <div
                                key={ws}
                                className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs group transition-colors ${
                                  isActive
                                    ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300'
                                    : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => switchWorkspace(ws)}
                                  className="flex items-center gap-2 flex-1 min-w-0 text-left"
                                  title={ws}
                                >
                                  <Folder size={13} className="shrink-0 opacity-75" />
                                  <div className="min-w-0 flex-1">
                                    <div className="font-medium truncate">{label}</div>
                                    <div className="text-[10px] text-slate-400 font-mono truncate">{ws}</div>
                                  </div>
                                  {isActive && <Check size={13} className="text-blue-500 shrink-0" />}
                                </button>
                                {!isActive && (
                                  <button
                                    type="button"
                                    onClick={() => removeWorkspace(ws)}
                                    className="p-1 text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 rounded transition-opacity"
                                    title="Remove from saved list"
                                    aria-label={`Remove ${label}`}
                                  >
                                    <X size={12} />
                                  </button>
                                )}
                              </div>
                            );
                          })
                        ) : (
                          <div className="py-4 text-center text-xs text-slate-400">
                            No workspaces match &ldquo;{workspaceSearch}&rdquo;
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>

          <button
            onClick={() => setIsDark((prev) => !prev)}
            className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDark ? <Sun size={17} /> : <Moon size={17} />}
          </button>

          {activeTab && (
            <>
              <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />
              <button
                onClick={() => setIsEditMode((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  isEditMode
                    ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {isEditMode ? <Eye size={14} /> : <Edit3 size={14} />}
                <span>{isEditMode ? 'Preview' : 'Edit'}</span>
              </button>
              {isEditMode && (
                <button
                  onClick={saveFile}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    isDirty
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <Save size={14} />
                  <span>Save{isDirty ? ' *' : ''}</span>
                </button>
              )}
            </>
          )}
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex-1 overflow-hidden">
        <PanelGroup direction="horizontal">
          {!isSidebarCollapsed && (
            <>
              <Panel defaultSize={20} minSize={15} maxSize={35} className="no-print">
                <Sidebar
                  data={tree}
                  activePath={activeTabId}
                  onSelectFile={openFile}
                  onSearch={handleSearch}
                  onCollapse={() => setIsSidebarCollapsed(true)}
                  searchStatus={searchStatus}
                  onReindex={handleReindex}
                  isReindexing={isReindexing}
                  onCreateEntry={handleCreateEntry}
                  onRenameEntry={handleRenameEntry}
                  onDeleteEntry={handleDeleteEntry}
                />
              </Panel>
              <PanelResizeHandle className="no-print" />
            </>
          )}

          <Panel>
            <div className="h-full flex flex-col bg-white dark:bg-slate-950">
              {activeTab ? (
                <>
                  <TabBar
                    tabs={tabs}
                    activeTabId={activeTabId}
                    onTabClick={setActiveTabId}
                    onCloseTab={closeTab}
                  />

                  {isEditMode ? (
                    <PanelGroup direction="horizontal">
                      <Panel defaultSize={50} minSize={30}>
                        <CodeEditor
                          value={activeTab.content}
                          onChange={updateContent}
                          onSave={saveFile}
                          isDark={isDark}
                        />
                      </Panel>
                      <PanelResizeHandle />
                      <Panel minSize={30}>
                        <Preview
                          content={activeTab.content}
                          metadata={activeTab}
                          isDark={isDark}
                          showToc={false}
                          onOpenRelativeFile={handleOpenRelativeFile}
                        />
                      </Panel>
                    </PanelGroup>
                  ) : (
                    <div className="flex-1 overflow-hidden">
                      <Preview
                        content={activeTab.content}
                        metadata={activeTab}
                        isDark={isDark}
                        showToc={true}
                        searchMatch={activeSearchMatch}
                        onClearSearchMatch={() => setPendingSearchMatch(null)}
                        onOpenRelativeFile={handleOpenRelativeFile}
                      />
                    </div>
                  )}
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center p-8 bg-gradient-to-b from-slate-50/70 to-white dark:from-slate-950 dark:to-slate-900/60">
                  <div className="max-w-lg w-full text-center">
                    <div className="w-14 h-14 mx-auto mb-5 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
                      <BookMarked className="text-white" size={26} />
                    </div>
                    <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mb-2">
                      Markdown Reader
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
                      Fast, local-first documentation for Windows &amp; macOS with live FTS5 search, Mermaid diagrams, GFM, math, and split-view editing.
                    </p>

                    <button
                      onClick={() => setIsPaletteOpen(true)}
                      className="inline-flex items-center gap-2.5 px-5 py-2.5 mb-8 rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white text-sm font-medium shadow-sm transition-colors"
                    >
                      <Search size={15} />
                      Search or jump to a doc
                      <kbd className="ml-1 px-1.5 py-0.5 text-[10px] bg-white/15 rounded font-mono">
                        ⌘K
                      </kbd>
                    </button>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                      <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                        <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
                          <Sparkles size={13} className="text-blue-500" />
                          Live FTS5 &amp; Auto-Sync
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          BM25 search with jump-to-match highlighting and real-time refresh on external edits.
                        </p>
                      </div>
                      <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                        <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
                          <Keyboard size={13} className="text-indigo-500" />
                          Shortcuts
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          <span className="font-mono text-[11px]">⌘K</span> search ·{' '}
                          <span className="font-mono text-[11px]">⌘E</span> edit ·{' '}
                          <span className="font-mono text-[11px]">⌘S</span> save
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </Panel>
        </PanelGroup>
      </div>

      {/* Global Cmd+K Command Palette */}
      <CommandPalette
        isOpen={isPaletteOpen}
        onClose={() => setIsPaletteOpen(false)}
        tree={tree}
        recentFiles={recentFiles}
        onSelectFile={openFile}
        onSearch={handleSearch}
        searchStatus={searchStatus}
      />
    </div>
  );
}

export default App;
