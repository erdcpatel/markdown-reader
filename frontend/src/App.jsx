import { useState, useEffect } from 'react'
import axios from 'axios';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import { Edit3, Eye, Save, FileText, Menu, X as CloseIcon } from 'lucide-react';
import Sidebar from './components/Sidebar';
import TabBar from './components/TabBar';
import CodeEditor from './components/Editor';
import Preview from './components/Preview';

import './index.css';

function App() {
  const [tree, setTree] = useState([]);
  const [docsRoot, setDocsRoot] = useState(() => localStorage.getItem('docsRoot') || '');
  const [docsRootInput, setDocsRootInput] = useState(docsRoot);
  const [tabs, setTabs] = useState([]); // [{ name, path, content, isDirty }]
  const [activeTabId, setActiveTabId] = useState(null);
  const [isEditMode, setIsEditMode] = useState(false); // Default to Reader Mode
  const [showAllFiles, setShowAllFiles] = useState(false); // Default to markdown-only
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false); // Sidebar visibility

  useEffect(() => {
    // Load initial tree for configured docs root
    fetchTree();
  }, []);

  // Re-fetch when docsRoot changes
  useEffect(() => {
    fetchTree();
  }, [docsRoot]);

  const fetchTree = async () => {
    try {
      const params = docsRoot ? { path: docsRoot } : {};
      const res = await axios.get('/api/tree', { params });
      setTree(res.data);
    } catch (e) {
      console.error("Failed to fetch tree", e);
    }
  };

  const openFile = async (fileItem) => {
    // If already open in current state, just activate it
    if (tabs.find(t => t.path === fileItem.path)) {
      setActiveTabId(fileItem.path);
      return;
    }

    // Fetch content (use params to avoid manual query string assembly)
    try {
      const res = await axios.get('/api/file', { params: { path: fileItem.path } });
      const newTab = {
        name: fileItem.name,
        path: fileItem.path,
        content: res.data.content,
        originalContent: res.data.content
      };

      // Functional updater to avoid stale-state/race conditions
      setTabs(prev => {
        if (prev.find(t => t.path === fileItem.path)) return prev;
        return [...prev, newTab];
      });

      // Activate after scheduling the new tab
      setActiveTabId(fileItem.path);
      setIsEditMode(false); // Default to Reader Mode when opening file
    } catch (e) {
      console.error("Failed to open file", e);
    }
  };

  const closeTab = (path) => {
    const newTabs = tabs.filter(t => t.path !== path);
    setTabs(newTabs);
    if (activeTabId === path) {
      setActiveTabId(newTabs.length > 0 ? newTabs[newTabs.length - 1].path : null);
    }
  };

  const updateContent = (newContent) => {
    setTabs(prev => prev.map(t => {
      if (t.path === activeTabId) {
        return { ...t, content: newContent };
      }
      return t;
    }));
  };

  const saveFile = async () => {
    const tab = tabs.find(t => t.path === activeTabId);
    if (!tab) return;
    try {
      await axios.post('/api/file', { path: tab.path, content: tab.content });
      // Update original content to mark as saved (functional update)
      setTabs(prev => prev.map(t => {
        if (t.path === activeTabId) {
          return { ...t, originalContent: t.content };
        }
        return t;
      }));
      showNotification('File saved successfully!');
    } catch (e) {
      showNotification('Failed to save: ' + e.message, 'error');
    }
  };

  const showNotification = (message, type = 'success') => {
    // Simple alert for now - can be enhanced with toast notifications
    alert(message);
  };

  const toggleEditMode = () => {
    setIsEditMode(!isEditMode);
  };

  const activeTab = tabs.find(t => t.path === activeTabId);
  const isDirty = activeTab && activeTab.content !== activeTab.originalContent;

  return (
    <div className="h-screen w-screen flex flex-col bg-gray-50">
      {/* Professional Header */}
      <div className="h-14 bg-gradient-to-r from-slate-800 to-slate-900 border-b border-slate-700 flex items-center px-6 justify-between shadow-lg">
        <div className="flex items-center gap-3">
          {isSidebarCollapsed && (
            <button
              onClick={() => setIsSidebarCollapsed(false)}
              className="p-2 hover:bg-slate-700 rounded transition-colors"
              title="Show sidebar"
            >
              <Menu size={20} className="text-gray-300" />
            </button>
          )}
          <FileText className="text-blue-400" size={24} />
          <div>
            <h1 className="font-bold text-white text-lg">Markdown Reader</h1>
            <p className="text-xs text-gray-400">Professional Documentation Viewer</p>
          </div>
        </div>
                  <div className="flex items-center gap-3">
                    <div className="hidden sm:flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Docs root (optional)"
                        value={docsRootInput}
                        onChange={(e) => setDocsRootInput(e.target.value)}
                        className="text-sm rounded px-2 py-1 border bg-white"
                        style={{ width: 360 }}
                      />
                      <button
                        onClick={() => {
                          setDocsRoot(docsRootInput.trim());
                          if (docsRootInput.trim()) localStorage.setItem('docsRoot', docsRootInput.trim());
                          else localStorage.removeItem('docsRoot');
                        }}
                        className="px-3 py-1 bg-slate-700 text-white rounded text-sm"
                      >
                        Set Root
                      </button>
                    </div>
          {activeTab && (
            <>
              <button
                onClick={toggleEditMode}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${isEditMode
                  ? 'bg-blue-600 text-white hover:bg-blue-700'
                  : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300'
                  }`}
              >
                {isEditMode ? (
                  <>
                    <Eye size={16} />
                    Preview
                  </>
                ) : (
                  <>
                    <Edit3 size={16} />
                    Edit
                  </>
                )}
              </button>
              {isEditMode && (
                <button
                  onClick={saveFile}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${isDirty
                    ? 'bg-green-600 text-white hover:bg-green-700'
                    : 'bg-gray-600 text-white hover:bg-gray-700 opacity-75'
                    }`}
                >
                  <Save size={16} />
                  Save {isDirty && '*'}
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-hidden">
        <PanelGroup direction="horizontal">
          {/* Sidebar - Collapsible */}
          {!isSidebarCollapsed && (
            <>
              <Panel defaultSize={20} minSize={15} maxSize={35}>
                <div className="h-full relative">
                  <button
                    onClick={() => setIsSidebarCollapsed(true)}
                    className="absolute top-2 right-2 z-20 p-1.5 hover:bg-gray-200 rounded transition-colors"
                    title="Hide sidebar"
                  >
                    <CloseIcon size={16} className="text-gray-600" />
                  </button>
                  <Sidebar
                    data={tree}
                    onSelectFile={openFile}
                    showAllFiles={showAllFiles}
                    onToggleShowAllFiles={() => setShowAllFiles(!showAllFiles)}
                    onSearch={async (query) => {
                      try {
                        const params = { q: query };
                        if (docsRoot) params.path = docsRoot;
                        const response = await axios.get('/api/search', { params });
                        return response.data;
                      } catch (error) {
                        console.error("Search API error:", error);
                        return [];
                      }
                    }}
                  />
                </div>
              </Panel>
              <PanelResizeHandle />
            </>
          )}

          {/* Main Content Area */}
          <Panel>
            <div className="h-full flex flex-col bg-white">
              {activeTab ? (
                <>
                  <TabBar
                    tabs={tabs}
                    activeTabId={activeTabId}
                    onTabClick={setActiveTabId}
                    onCloseTab={closeTab}
                  />

                  {/* Content Area - Toggle between Reader and Edit modes */}
                  {isEditMode ? (
                    // Edit Mode - Split View
                    <PanelGroup direction="horizontal">
                      <Panel defaultSize={50} minSize={30}>
                        <CodeEditor
                          value={activeTab.content}
                          onChange={updateContent}
                        />
                      </Panel>
                      <PanelResizeHandle />
                      <Panel minSize={30}>
                        <Preview content={activeTab.content} />
                      </Panel>
                    </PanelGroup>
                  ) : (
                    // Reader Mode - Full Width Preview
                    <div className="flex-1 overflow-hidden">
                      <Preview content={activeTab.content} />
                    </div>
                  )}
                </>
              ) : (
                // Welcome Screen
                <div className="flex-1 flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
                  <div className="text-center max-w-md px-6">
                    <FileText className="mx-auto mb-4 text-gray-400" size={64} />
                    <h2 className="text-2xl font-bold text-gray-800 mb-2">Welcome to Markdown Reader Pro</h2>
                    <p className="text-gray-600 mb-6">Select a markdown file from the sidebar to begin reading</p>
                    <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200 text-left">
                      <p className="text-sm text-gray-700 mb-2"><strong>Tips:</strong></p>
                      <ul className="text-sm text-gray-600 space-y-1">
                        <li>• Files open in Reader Mode by default</li>
                        <li>• Click "Edit" to enter Edit Mode</li>
                        <li>• Supports Mermaid diagrams</li>
                        <li>• Only markdown files (.md) are shown</li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </Panel>
        </PanelGroup>
      </div>
    </div>
  )
}

export default App
