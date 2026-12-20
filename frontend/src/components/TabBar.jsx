import React from 'react';
import { X, FileText, ChevronLeft, ChevronRight } from 'lucide-react';

export default function TabBar({ tabs, activeTabId, onTabClick, onCloseTab }) {
  const scrollContainerRef = React.useRef(null);

  const scrollTabs = (direction) => {
    if (scrollContainerRef.current) {
      const scrollAmount = 220;
      scrollContainerRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth',
      });
    }
  };

  React.useEffect(() => {
    const activeElement = scrollContainerRef.current?.querySelector('[data-tab-active="true"]');
    if (activeElement) {
      activeElement.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [activeTabId]);

  return (
    <div className="flex bg-slate-100/80 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 h-10 items-center relative shrink-0 no-print">
      {tabs.length > 5 && (
        <button
          onClick={() => scrollTabs('left')}
          className="h-full px-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors border-r border-slate-200 dark:border-slate-800"
          aria-label="Scroll tabs left"
        >
          <ChevronLeft size={15} />
        </button>
      )}

      <div
        ref={scrollContainerRef}
        className="flex overflow-x-auto scrollbar-hide flex-1 h-full"
      >
        {tabs.map((tab) => {
          const isActive = tab.path === activeTabId;
          const isDirty = tab.content !== tab.originalContent;
          return (
            <div
              key={tab.path}
              data-tab-active={isActive}
              onClick={() => onTabClick(tab.path)}
              role="tab"
              aria-selected={isActive}
              className={`group relative flex items-center px-3.5 h-full border-r border-slate-200/80 dark:border-slate-800 min-w-[130px] max-w-[220px] cursor-pointer text-[13px] select-none transition-colors shrink-0 ${
                isActive
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-medium'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {isActive && (
                <span className="absolute top-0 left-0 right-0 h-[2px] bg-blue-500" />
              )}
              <FileText
                size={13}
                className={`mr-2 shrink-0 ${
                  isActive ? 'text-blue-500 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'
                }`}
              />
              <span className="truncate flex-1">{tab.name}</span>
              {isDirty && (
                <span
                  className="ml-1.5 w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0"
                  title="Unsaved changes"
                />
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onCloseTab(tab.path);
                }}
                aria-label={`Close ${tab.name}`}
                className={`ml-1.5 p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-opacity ${
                  isActive ? 'opacity-70 hover:opacity-100' : 'opacity-0 group-hover:opacity-70 hover:opacity-100'
                }`}
              >
                <X size={13} />
              </button>
            </div>
          );
        })}
      </div>

      {tabs.length > 5 && (
        <button
          onClick={() => scrollTabs('right')}
          className="h-full px-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors border-l border-slate-200 dark:border-slate-800"
          aria-label="Scroll tabs right"
        >
          <ChevronRight size={15} />
        </button>
      )}
    </div>
  );
}
