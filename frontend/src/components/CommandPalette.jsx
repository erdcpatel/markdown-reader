import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  FileText,
  CornerDownLeft,
  Hash,
  Sparkles,
  Loader2,
  X,
  Clock,
} from 'lucide-react';
import { HighlightedText } from '../utils/highlight';
import { flattenFiles } from '../utils/markdown';

export default function CommandPalette({
  isOpen,
  onClose,
  tree,
  recentFiles = [],
  onSelectFile,
  onSearch,
  searchStatus,
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  const allFiles = useMemo(() => flattenFiles(tree), [tree]);

  // Reset & focus when opening
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setResults([]);
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  // Debounced full-text search
  useEffect(() => {
    if (!isOpen) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setIsSearching(false);
      setActiveIndex(0);
      return;
    }

    let cancelled = false;
    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await onSearch(trimmed);
        if (!cancelled) {
          setResults(Array.isArray(res) ? res : []);
          setActiveIndex(0);
        }
      } catch (e) {
        if (!cancelled) {
          console.error('Command palette search failed:', e);
          setResults([]);
        }
      } finally {
        if (!cancelled) setIsSearching(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, isOpen, onSearch]);

  // Build visible items: full-text matches when querying, else recent files + quick file list
  const items = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (trimmed.length >= 2) {
      return results.map((r) => ({ ...r, kind: 'search' }));
    }
    if (!trimmed && recentFiles.length > 0) {
      const recentPaths = new Set(recentFiles.map((f) => f.path));
      const recents = recentFiles
        .filter((r) => allFiles.some((f) => f.path === r.path))
        .slice(0, 5)
        .map((f) => ({ ...f, kind: 'recent' }));
      const rest = allFiles
        .filter((f) => !recentPaths.has(f.path))
        .slice(0, Math.max(4, 12 - recents.length))
        .map((f) => ({ ...f, kind: 'file' }));
      return [...recents, ...rest];
    }
    const filtered = trimmed
      ? allFiles.filter(
          (f) =>
            f.name.toLowerCase().includes(trimmed) ||
            (f.relative_path || '').toLowerCase().includes(trimmed)
        )
      : allFiles;
    return filtered.slice(0, 12).map((f) => ({ ...f, kind: 'file' }));
  }, [query, results, allFiles, recentFiles]);

  // Keep active row in view
  useEffect(() => {
    if (!listRef.current) return;
    const el = listRef.current.querySelector(`[data-idx="${activeIndex}"]`);
    if (el) el.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  if (!isOpen) return null;

  const handleSelect = (item) => {
    const matchInfo =
      item.kind === 'search'
        ? {
            query: query.trim(),
            highlights: item.highlights,
            line: item.line,
            heading: item.heading,
            snippet: item.snippet,
          }
        : null;
    onSelectFile({ path: item.path, name: item.name, relative_path: item.relative_path }, matchInfo);
    onClose();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (items.length ? (prev + 1) % items.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (items.length ? (prev - 1 + items.length) % items.length : 0));
    } else if (e.key === 'Enter' && items[activeIndex]) {
      e.preventDefault();
      handleSelect(items[activeIndex]);
    }
  };

  const searchModeLabel = searchStatus?.fts5_available ? 'FTS5 Index' : 'Live Scan';

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-slate-950/50 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Search documentation"
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700/80 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Input bar */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
          {isSearching ? (
            <Loader2 size={18} className="text-blue-500 animate-spin shrink-0" />
          ) : (
            <Search size={18} className="text-slate-400 shrink-0" />
          )}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search across all markdown docs or jump to a file..."
            className="flex-1 bg-transparent text-slate-900 dark:text-slate-100 placeholder-slate-400 text-sm focus:outline-none"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded"
              aria-label="Clear search"
            >
              <X size={15} />
            </button>
          )}
          <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded">
            ESC
          </kbd>
        </div>

        {/* Results list */}
        <div ref={listRef} className="max-h-[52vh] overflow-y-auto p-2">
          <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center justify-between">
            <span>{query.trim().length >= 2 ? `Search Results (${items.length})` : 'Quick Open'}</span>
            <span className="inline-flex items-center gap-1 normal-case font-medium text-[10px] text-slate-400">
              <Sparkles size={11} className="text-blue-500" />
              {searchModeLabel}
            </span>
          </div>

          {items.length > 0 ? (
            items.map((item, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={`${item.path}-${idx}`}
                  data-idx={idx}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => handleSelect(item)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl transition-colors flex flex-col gap-1 ${
                    isSelected
                      ? 'bg-blue-50 dark:bg-blue-500/15 ring-1 ring-blue-200 dark:ring-blue-500/30'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {item.kind === 'recent' ? (
                      <Clock
                        size={14}
                        className={isSelected ? 'text-blue-600 dark:text-blue-400 shrink-0' : 'text-amber-500 shrink-0'}
                      />
                    ) : (
                      <FileText
                        size={15}
                        className={isSelected ? 'text-blue-600 dark:text-blue-400 shrink-0' : 'text-slate-400 shrink-0'}
                      />
                    )}
                    <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {item.name}
                    </span>
                    {item.kind === 'recent' && (
                      <span className="text-[10px] font-medium text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 px-1.5 py-0.5 rounded shrink-0">
                        Recent
                      </span>
                    )}
                    {item.kind === 'search' && item.heading && (
                      <span className="inline-flex items-center gap-0.5 text-[11px] text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded truncate max-w-[180px]">
                        <Hash size={10} />
                        {item.heading}
                      </span>
                    )}
                    <span className="ml-auto flex items-center gap-2 shrink-0 text-[11px] text-slate-400">
                      {item.kind === 'search' && item.line != null && (
                        <span className="font-mono">L{item.line}</span>
                      )}
                      {isSelected && <CornerDownLeft size={13} className="text-blue-500" />}
                    </span>
                  </div>

                  {item.kind === 'search' && item.snippet ? (
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 pl-6 leading-relaxed">
                      <HighlightedText text={item.snippet} terms={item.highlights} />
                    </p>
                  ) : item.relative_path ? (
                    <p className="text-[11px] text-slate-400 pl-6 truncate font-mono">
                      {item.relative_path}
                    </p>
                  ) : null}
                </button>
              );
            })
          ) : !isSearching ? (
            <div className="py-12 text-center text-slate-400">
              <Search size={28} className="mx-auto mb-2 opacity-40" />
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                No matching documents
              </p>
              <p className="text-xs mt-1">Try a different keyword or fewer words</p>
            </div>
          ) : null}
        </div>

        {/* Footer hints */}
        <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/80 flex items-center gap-4 text-[11px] text-slate-400">
          <span className="flex items-center gap-1">
            <kbd className="px-1 py-0.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-[10px]">↑↓</kbd>
            Navigate
          </span>
          <span className="flex items-center gap-1">
            <kbd className="px-1 py-0.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-[10px]">↵</kbd>
            Open
          </span>
          <span className="flex items-center gap-1">
            <kbd className="px-1 py-0.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-[10px]">esc</kbd>
            Close
          </span>
        </div>
      </div>
    </div>
  );
}
