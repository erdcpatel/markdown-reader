import React, { useState, useEffect } from 'react';
import { ChevronRight, ChevronDown, File, Folder, FolderOpen, Search, X } from 'lucide-react';

const FileItem = ({ item, level, onSelect }) => {
    const [isOpen, setIsOpen] = useState(false);
    const isDir = item.type === 'directory';
    const paddingLeft = `${level * 16 + 16}px`;

    const handleClick = (e) => {
        e.stopPropagation();
        if (isDir) {
            setIsOpen(!isOpen);
        } else {
            onSelect(item);
        }
    };

    return (
        <div>
            <div
                className={`flex items-center py-2 px-2 cursor-pointer text-sm select-none transition-all group ${isDir
                    ? 'hover:bg-slate-100'
                    : 'hover:bg-blue-50 hover:border-l-2 hover:border-blue-500'
                    }`}
                style={{ paddingLeft }}
                onClick={handleClick}
            >
                <span className="mr-2 opacity-60 transition-opacity group-hover:opacity-100">
                    {isDir ? (
                        isOpen ? <ChevronDown size={16} className="text-slate-600" /> : <ChevronRight size={16} className="text-slate-600" />
                    ) : <span className="w-4 inline-block" />}
                </span>
                <span className="mr-2">
                    {isDir ? (
                        isOpen ? <FolderOpen size={18} className="text-blue-500" /> : <Folder size={18} className="text-blue-400" />
                    ) : <File size={16} className="text-slate-500" />}
                </span>
                <span className={`truncate flex-1 ${isDir ? 'font-semibold text-slate-700' : 'text-slate-600'}`}>
                    {item.name}
                </span>
            </div>
            {isDir && isOpen && item.children && (
                <div>
                    {item.children.map((child, idx) => (
                        <FileItem key={idx} item={child} level={level + 1} onSelect={onSelect} />
                    ))}
                </div>
            )}
        </div>
    );
};

export default function Sidebar({ data, onSelectFile, onSearch }) {
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [isSearching, setIsSearching] = useState(false);

    useEffect(() => {
        const delayDebounceFn = setTimeout(async () => {
            if (searchQuery.length >= 2) {
                setIsSearching(true);
                try {
                    const response = await onSearch(searchQuery);
                    setSearchResults(response || []);
                } catch (error) {
                    console.error("Search error:", error);
                } finally {
                    setIsSearching(false);
                }
            } else {
                setSearchResults([]);
                setIsSearching(false);
            }
        }, 300);

        return () => clearTimeout(delayDebounceFn);
    }, [searchQuery, onSearch]);

    if (!data) return (
        <div className="h-full bg-white border-r border-gray-200 flex items-center justify-center">
            <div className="text-center p-4">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-2"></div>
                <p className="text-sm text-gray-500">Loading files...</p>
            </div>
        </div>
    );

    return (
        <div className="h-full flex flex-col bg-white border-r border-gray-200 overflow-hidden">
            <div className="sticky top-0 bg-gradient-to-r from-slate-50 to-gray-50 px-4 py-3 border-b border-gray-200 z-10 space-y-3">
                <div className="flex justify-between items-center">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                        Explorer
                    </h3>
                    <p className="text-xs text-slate-400">Markdown Files</p>
                </div>

                {/* Search Bar */}
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                    <input
                        type="text"
                        placeholder="Search documentation..."
                        className="w-full bg-white border border-slate-200 rounded-md py-1.5 pl-9 pr-8 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    {searchQuery && (
                        <button
                            onClick={() => setSearchQuery('')}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                            <X size={14} />
                        </button>
                    )}
                </div>
            </div>

            <div className="flex-1 overflow-y-auto py-2">
                {searchQuery.length >= 2 ? (
                    <div className="px-2">
                        <div className="px-2 py-2 text-xs font-semibold text-slate-500 uppercase tracking-wider flex justify-between items-center">
                            Search Results
                            {isSearching && <div className="animate-pulse">Searching...</div>}
                        </div>
                        {searchResults.length > 0 ? (
                            searchResults.map((result, idx) => (
                                <div
                                    key={idx}
                                    onClick={() => onSelectFile({ path: result.path, name: result.name })}
                                    className="p-3 mb-1 rounded-md hover:bg-blue-50 cursor-pointer border border-transparent hover:border-blue-100 transition-all group"
                                >
                                    <div className="flex items-center gap-2 mb-1">
                                        <File size={14} className="text-blue-500" />
                                        <span className="text-sm font-medium text-slate-700 truncate">{result.name}</span>
                                        <span className="text-[10px] text-slate-400 ml-auto whitespace-nowrap">Line {result.line}</span>
                                    </div>
                                    <div className="text-xs text-slate-500 line-clamp-2 italic pl-5 group-hover:text-slate-600">
                                        "{result.snippet}"
                                    </div>
                                </div>
                            ))
                        ) : !isSearching && (
                            <div className="px-4 py-8 text-center text-slate-400">
                                <Search className="mx-auto mb-2 opacity-50" size={32} />
                                <p className="text-sm font-medium">No results found</p>
                                <p className="text-[10px]">Try a different search term</p>
                            </div>
                        )}
                    </div>
                ) : (
                    <div>
                        {data.length > 0 ? (
                            data.map((item, idx) => (
                                <FileItem key={idx} item={item} level={0} onSelect={onSelectFile} />
                            ))
                        ) : (
                            <div className="px-4 py-8 text-center">
                                <File className="mx-auto mb-2 text-gray-300" size={32} />
                                <p className="text-sm text-gray-500">No markdown files found</p>
                                <p className="text-xs text-gray-400 mt-1">Add .md files to get started</p>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
