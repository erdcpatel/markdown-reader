import React from 'react';
import { ListTree } from 'lucide-react';

export default function TableOfContents({ headings, activeId, onNavigate }) {
  if (!headings || headings.length === 0) return null;

  return (
    <aside className="hidden xl:flex flex-col w-60 shrink-0 border-l border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/30 p-5 overflow-y-auto no-print">
      <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
        <ListTree size={13} />
        On This Page
      </div>
      <nav className="space-y-1">
        {headings.map((h) => {
          const isActive = h.id === activeId;
          const indent = h.level === 1 ? 'pl-0' : h.level === 2 ? 'pl-3' : 'pl-6';
          return (
            <button
              key={h.id}
              onClick={() => onNavigate(h.id)}
              className={`w-full text-left text-[12.5px] leading-snug py-1 pr-2 rounded-r transition-colors border-l-2 ${indent} ${
                isActive
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400 font-medium'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
              title={h.text}
            >
              <span className="block truncate">{h.text}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
