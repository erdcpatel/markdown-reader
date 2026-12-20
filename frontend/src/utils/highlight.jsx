import React from 'react';

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Safely highlight matching terms in plain text using <mark> elements.
 * Never injects raw HTML.
 */
export function HighlightedText({ text, terms = [], className = '' }) {
  if (!text) return null;
  const cleanTerms = [...new Set(terms.filter((t) => typeof t === 'string' && t.trim().length > 0))];
  if (cleanTerms.length === 0) {
    return <span className={className}>{text}</span>;
  }

  // Sort longest first so broader matches win
  cleanTerms.sort((a, b) => b.length - a.length);
  const regex = new RegExp(`(${cleanTerms.map(escapeRegExp).join('|')})`, 'gi');
  const parts = String(text).split(regex);
  const lowerSet = new Set(cleanTerms.map((t) => t.toLowerCase()));

  return (
    <span className={className}>
      {parts.map((part, idx) => {
        if (lowerSet.has(part.toLowerCase())) {
          return (
            <mark
              key={idx}
              className="bg-amber-200/80 dark:bg-amber-500/30 text-slate-900 dark:text-amber-100 rounded px-0.5 font-medium"
            >
              {part}
            </mark>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </span>
  );
}
