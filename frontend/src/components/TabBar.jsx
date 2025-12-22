import React from 'react';
import { X, FileCode, ChevronLeft, ChevronRight } from 'lucide-react';

export default function TabBar({ tabs, activeTabId, onTabClick, onCloseTab }) {
    const scrollContainerRef = React.useRef(null);

    const scrollTabs = (direction) => {
        if (scrollContainerRef.current) {
            const scrollAmount = 200;
            scrollContainerRef.current.scrollBy({
                left: direction === 'left' ? -scrollAmount : scrollAmount,
                behavior: 'smooth'
            });
        }
    };

    const scrollToActiveTab = () => {
        const activeElement = document.querySelector('[data-tab-active="true"]');
        if (activeElement && scrollContainerRef.current) {
            activeElement.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
        }
    };

    React.useEffect(() => {
        scrollToActiveTab();
    }, [activeTabId]);

    return (
        <div className="flex bg-slate-50 border-b border-gray-200 h-10 items-center shadow-sm relative">
            {tabs.length > 5 && (
                <button
                    onClick={() => scrollTabs('left')}
                    className="absolute left-0 z-10 h-full px-2 bg-gradient-to-r from-slate-50 to-transparent hover:from-slate-100"
                >
                    <ChevronLeft size={16} className="text-gray-600" />
                </button>
            )}

            <div
                ref={scrollContainerRef}
                className="flex overflow-x-auto scrollbar-hide flex-1"
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            >
                {tabs.map(tab => {
                    const isActive = tab.path === activeTabId;
                    return (
                        <div
                            key={tab.path}
                            data-tab-active={isActive}
                            onClick={() => onTabClick(tab.path)}
                            className={`
                                group flex items-center px-4 h-10 border-r border-gray-200 min-w-[140px] max-w-[220px] cursor-pointer text-sm select-none transition-all flex-shrink-0
                                ${isActive ? 'bg-white text-gray-900 font-medium shadow-sm' : 'bg-slate-50 text-gray-600 hover:bg-gray-100'}
                            `}
                        >
                            <FileCode size={14} className={`mr-2 ${isActive ? 'text-blue-500' : 'text-gray-400'}`} />
                            <span className="truncate flex-1">{tab.name}</span>
                            <button
                                onClick={(e) => { e.stopPropagation(); onCloseTab(tab.path); }}
                                className={`ml-2 p-1 rounded hover:bg-gray-200 transition-all ${isActive ? 'opacity-70 hover:opacity-100' : 'opacity-0 group-hover:opacity-70 hover:opacity-100'}`}
                            >
                                <X size={14} />
                            </button>
                        </div>
                    );
                })}
            </div>

            {tabs.length > 5 && (
                <button
                    onClick={() => scrollTabs('right')}
                    className="absolute right-0 z-10 h-full px-2 bg-gradient-to-l from-slate-50 to-transparent hover:from-slate-100"
                >
                    <ChevronRight size={16} className="text-gray-600" />
                </button>
            )}

            <style jsx>{`
                .scrollbar-hide::-webkit-scrollbar {
                    display: none;
                }
            `}</style>
        </div>
    );
}
