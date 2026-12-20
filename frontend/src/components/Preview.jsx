import React, { useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeHighlight from 'rehype-highlight';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import mermaid from 'mermaid';
import {
  X,
  Maximize2,
  Copy,
  Check,
  Clock,
  BookOpen,
  ChevronRight,
  Printer,
} from 'lucide-react';
import {
  extractHeadings,
  resolveImageSrc,
  resolveMarkdownLink,
  slugifyHeading,
} from '../utils/markdown';
import TableOfContents from './TableOfContents';

class PreviewErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('Preview render error:', error, info);
  }

  componentDidUpdate(prevProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, error: null });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 bg-red-50 dark:bg-red-950/40 rounded-xl border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300">
          <h3 className="font-semibold mb-2">Failed to render preview</h3>
          <pre className="whitespace-pre-wrap text-xs font-mono">{String(this.state.error)}</pre>
        </div>
      );
    }
    return this.props.children;
  }
}

const ImageModal = ({ src, alt, onClose }) => {
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 bg-slate-950/90 backdrop-blur-sm z-50 flex items-center justify-center p-6"
      onClick={onClose}
    >
      <button
        onClick={onClose}
        className="absolute top-5 right-5 p-2.5 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors"
        aria-label="Close fullscreen preview"
      >
        <X size={20} />
      </button>
      <img
        src={src}
        alt={alt}
        className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      />
    </div>
  );
};

const CodeBlock = ({ language, rawCode, children }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(rawCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="my-5 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 shadow-sm">
      <div className="flex items-center justify-between px-4 py-2 bg-slate-800/80 border-b border-slate-700/80 text-xs">
        <span className="font-mono text-slate-300 lowercase">
          {language || 'text'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 text-slate-400 hover:text-white transition-colors"
        >
          {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="!border-0 !rounded-none !m-0">{children}</pre>
    </div>
  );
};

const MermaidBlock = ({ code, isDark, onImageClick }) => {
  const ref = useRef(null);
  const [svg, setSvg] = useState('');
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const trimmed = (code || '').trim();
    if (!trimmed) {
      setSvg('');
      setError('Empty Mermaid diagram block.');
      return;
    }

    let cancelled = false;
    const id = 'mermaid-' + Math.random().toString(36).slice(2, 11);

    const cleanupMermaidTemp = () => {
      document.getElementById(`d${id}`)?.remove();
      document.getElementById(id)?.remove();
    };

    mermaid.initialize({
      startOnLoad: false,
      suppressErrorRendering: true,
      theme: isDark ? 'dark' : 'default',
      securityLevel: 'strict',
      fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    });

    mermaid
      .render(id, trimmed)
      .then(({ svg: rendered }) => {
        cleanupMermaidTemp();
        if (!cancelled) {
          setSvg(rendered);
          setError(null);
        }
      })
      .catch((e) => {
        cleanupMermaidTemp();
        if (!cancelled) {
          setSvg('');
          const msg = e?.message || String(e) || 'Invalid Mermaid syntax';
          setError(msg.split('\n')[0].slice(0, 220));
        }
      });

    return () => {
      cancelled = true;
      cleanupMermaidTemp();
    };
  }, [code, isDark]);

  const handleFullscreen = () => {
    if (error) return;
    const svgElement = ref.current?.querySelector('svg');
    if (!svgElement) return;
    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svgElement);
    const svgDataUrl =
      'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgString)));
    onImageClick({ src: svgDataUrl, alt: 'Mermaid Diagram' });
  };

  const handleCopySource = async (e) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore
    }
  };

  if (error) {
    return (
      <div className="my-5 rounded-xl border border-amber-300 dark:border-amber-800/80 bg-amber-50/70 dark:bg-amber-950/30 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2 border-b border-amber-200 dark:border-amber-800/60 text-xs">
          <span className="font-semibold text-amber-800 dark:text-amber-300">
            Mermaid syntax error
          </span>
          <button
            type="button"
            onClick={handleCopySource}
            className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300 hover:underline"
            aria-label="Copy diagram source"
          >
            {copied ? <Check size={12} /> : <Copy size={12} />}
            {copied ? 'Copied' : 'Copy source'}
          </button>
        </div>
        <div className="px-4 py-2 text-xs text-amber-900/90 dark:text-amber-200/90 font-mono">
          {error}
        </div>
        {code?.trim() && (
          <pre className="!m-0 !rounded-none !border-0 !border-t !border-amber-200/80 dark:!border-amber-800/60 !text-xs">
            <code>{code}</code>
          </pre>
        )}
      </div>
    );
  }

  return (
    <div className="mermaid-diagram my-6 p-5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 hover:shadow-md transition-all group relative">
      <div
        className="w-full overflow-x-auto cursor-pointer"
        ref={ref}
        dangerouslySetInnerHTML={{ __html: svg }}
        onClick={handleFullscreen}
      />
      <div className="absolute top-3 right-3 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          type="button"
          onClick={handleCopySource}
          className="p-1.5 bg-white/90 dark:bg-slate-800/90 hover:bg-white dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-300 shadow-sm"
          title="Copy diagram source"
          aria-label="Copy diagram source"
        >
          {copied ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
        </button>
        <button
          type="button"
          onClick={handleFullscreen}
          className="p-1.5 bg-white/90 dark:bg-slate-800/90 hover:bg-white dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-300 shadow-sm"
          title="View fullscreen"
          aria-label="View diagram fullscreen"
        >
          <Maximize2 size={14} />
        </button>
      </div>
    </div>
  );
};

function extractTextFromChildren(children) {
  if (typeof children === 'string' || typeof children === 'number') {
    return String(children);
  }
  if (Array.isArray(children)) {
    return children.map(extractTextFromChildren).join('');
  }
  if (React.isValidElement(children) && children.props?.children) {
    return extractTextFromChildren(children.props.children);
  }
  return '';
}

export default function Preview({
  content,
  metadata = null,
  isDark = false,
  showToc = true,
  searchMatch = null,
  onClearSearchMatch = null,
  onOpenRelativeFile = null,
}) {
  const [fullscreenImage, setFullscreenImage] = useState(null);
  const [activeHeadingId, setActiveHeadingId] = useState(null);
  const [copiedMd, setCopiedMd] = useState(false);
  const scrollRef = useRef(null);
  const articleRef = useRef(null);

  const headings = useMemo(() => extractHeadings(content), [content]);

  // Jump-to-match & briefly pulse the matching block when opened from search
  useEffect(() => {
    if (!searchMatch || !articleRef.current) return;

    let bestEl = null;
    const findAndScroll = (applyHighlight) => {
      const container = articleRef.current;
      if (!container) return;

      if (!bestEl || !container.contains(bestEl)) {
        const terms = (searchMatch.highlights || []).map((t) => t.toLowerCase()).filter(Boolean);
        const headingSlug = searchMatch.heading ? slugifyHeading(searchMatch.heading) : null;
        const candidates = container.querySelectorAll('h1, h2, h3, h4, p, li, blockquote, td, pre');

        if (terms.length > 0) {
          for (const el of candidates) {
            const text = (el.textContent || '').toLowerCase();
            if (terms.every((t) => text.includes(t))) {
              bestEl = el;
              break;
            }
          }
          if (!bestEl) {
            for (const el of candidates) {
              const text = (el.textContent || '').toLowerCase();
              if (terms.some((t) => text.includes(t))) {
                bestEl = el;
                break;
              }
            }
          }
        }

        if (!bestEl && headingSlug) {
          bestEl = container.querySelector(`#${CSS.escape(headingSlug)}`);
        }
      }

      if (bestEl) {
        bestEl.scrollIntoView({ behavior: applyHighlight ? 'smooth' : 'auto', block: 'center' });
        if (applyHighlight) {
          bestEl.classList.remove('search-match-highlight');
          void bestEl.offsetWidth;
          bestEl.classList.add('search-match-highlight');
        }
      }
    };

    const timer1 = setTimeout(() => findAndScroll(true), 120);
    // Re-center once async Mermaid SVGs finish expanding
    const timer2 = setTimeout(() => {
      findAndScroll(false);
      if (onClearSearchMatch) onClearSearchMatch();
    }, 520);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, [searchMatch, content, onClearSearchMatch]);

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(content || '');
      setCopiedMd(true);
      setTimeout(() => setCopiedMd(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  // Track active heading while scrolling
  useEffect(() => {
    const container = scrollRef.current;
    if (!container || headings.length === 0) return;

    const handleScroll = () => {
      const containerTop = container.getBoundingClientRect().top;
      let current = headings[0]?.id || null;
      for (const h of headings) {
        const el = container.querySelector(`#${CSS.escape(h.id)}`);
        if (el) {
          const offset = el.getBoundingClientRect().top - containerTop;
          if (offset <= 80) {
            current = h.id;
          }
        }
      }
      setActiveHeadingId(current);
    };

    handleScroll();
    container.addEventListener('scroll', handleScroll, { passive: true });
    return () => container.removeEventListener('scroll', handleScroll);
  }, [headings]);

  const handleNavigate = (id) => {
    const el = scrollRef.current?.querySelector(`#${CSS.escape(id)}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setActiveHeadingId(id);
    }
  };

  // Heading ID de-duplication tracker per render pass
  const headingSeen = new Map();
  const makeHeadingComponent = (Tag) => {
    return function Heading({ children, ...props }) {
      const text = extractTextFromChildren(children);
      const base = slugifyHeading(text) || 'section';
      const count = headingSeen.get(base) || 0;
      headingSeen.set(base, count + 1);
      const id = count === 0 ? base : `${base}-${count}`;
      return (
        <Tag id={id} {...props}>
          {children}
        </Tag>
      );
    };
  };

  const components = {
    h1: makeHeadingComponent('h1'),
    h2: makeHeadingComponent('h2'),
    h3: makeHeadingComponent('h3'),
    pre({ children }) {
      const childArray = React.Children.toArray(children);
      const child = childArray[0];
      if (React.isValidElement(child)) {
        const className = child.props?.className || '';
        const match = /language-([\w-]+)/.exec(className);
        const language = match ? match[1] : '';
        const rawCode = extractTextFromChildren(child.props?.children).replace(/\n$/, '');

        const looksLikeMermaid =
          !language &&
          /^(graph |flowchart |sequenceDiagram|classDiagram|stateDiagram|erDiagram|gantt|pie |gitGraph)/.test(
            rawCode.trim()
          );

        if (language === 'mermaid' || looksLikeMermaid) {
          return (
            <MermaidBlock
              code={rawCode.trim()}
              isDark={isDark}
              onImageClick={setFullscreenImage}
            />
          );
        }

        return (
          <CodeBlock language={language} rawCode={rawCode}>
            <pre>{child}</pre>
          </CodeBlock>
        );
      }
      return <pre>{children}</pre>;
    },
    a({ href, children, ...props }) {
      const resolved = resolveMarkdownLink(href, metadata?.relative_path || '');
      if (resolved) {
        return (
          <a
            href={href}
            onClick={(e) => {
              e.preventDefault();
              if (resolved.isAnchorOnly && resolved.hash) {
                handleNavigate(slugifyHeading(resolved.hash));
              } else if (onOpenRelativeFile) {
                onOpenRelativeFile(resolved.relativePath, resolved.hash);
              }
            }}
            {...props}
          >
            {children}
          </a>
        );
      }
      return (
        <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
          {children}
        </a>
      );
    },
    img({ src, alt, ...props }) {
      const resolvedSrc = resolveImageSrc(src, metadata?.relative_path || '');
      return (
        <span className="relative inline-block group my-4">
          <img
            src={resolvedSrc}
            alt={alt}
            className="max-w-full h-auto rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer transition-all hover:shadow-lg"
            onClick={() => setFullscreenImage({ src: resolvedSrc, alt })}
            {...props}
          />
          <button
            type="button"
            onClick={() => setFullscreenImage({ src: resolvedSrc, alt })}
            className="absolute top-2.5 right-2.5 p-1.5 bg-slate-900/70 hover:bg-slate-900 rounded-lg text-white opacity-0 group-hover:opacity-100 transition-opacity"
            title="View fullscreen"
          >
            <Maximize2 size={14} />
          </button>
        </span>
      );
    },
  };

  const breadcrumbs = metadata?.relative_path
    ? metadata.relative_path.split(/[\\/]/)
    : [];

  return (
    <div className="h-full w-full flex overflow-hidden bg-white dark:bg-slate-950">
      <div
        ref={scrollRef}
        className="flex-1 h-full overflow-y-auto px-6 sm:px-10 lg:px-14 py-8 print-container"
      >
        <div className="max-w-3xl mx-auto">
          {/* Document Meta Strip */}
          {metadata && (
            <div className="mb-6 pb-4 border-b border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400 no-print">
              <div className="flex items-center gap-1 flex-wrap font-mono text-[11.5px]">
                {breadcrumbs.map((segment, i) => (
                  <React.Fragment key={i}>
                    {i > 0 && <ChevronRight size={12} className="text-slate-300 dark:text-slate-600" />}
                    <span
                      className={
                        i === breadcrumbs.length - 1
                          ? 'text-slate-800 dark:text-slate-200 font-medium'
                          : 'text-slate-400 dark:text-slate-500'
                      }
                    >
                      {segment}
                    </span>
                  </React.Fragment>
                ))}
              </div>
              <div className="flex items-center gap-2.5">
                {metadata.word_count != null && (
                  <span className="inline-flex items-center gap-1">
                    <BookOpen size={12} />
                    {metadata.word_count} words
                  </span>
                )}
                {metadata.reading_time_min != null && (
                  <span className="inline-flex items-center gap-1">
                    <Clock size={12} />
                    {metadata.reading_time_min} min read
                  </span>
                )}
                <span className="w-px h-3.5 bg-slate-200 dark:bg-slate-700" />
                <button
                  type="button"
                  onClick={handleCopyMarkdown}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
                  title="Copy raw markdown"
                >
                  {copiedMd ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                  <span className="hidden sm:inline">{copiedMd ? 'Copied' : 'Copy MD'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
                  title="Print or export to PDF"
                >
                  <Printer size={12} />
                  <span className="hidden sm:inline">PDF</span>
                </button>
              </div>
            </div>
          )}

          <div ref={articleRef} className="markdown-body">
            <PreviewErrorBoundary resetKey={metadata?.path || content?.slice(0, 64)}>
              <ReactMarkdown
                remarkPlugins={[remarkGfm, remarkMath]}
                rehypePlugins={[rehypeHighlight, [rehypeKatex, { throwOnError: false, strict: false }]]}
                components={components}
              >
                {content}
              </ReactMarkdown>
            </PreviewErrorBoundary>
          </div>
        </div>
      </div>

      {showToc && (
        <TableOfContents
          headings={headings}
          activeId={activeHeadingId}
          onNavigate={handleNavigate}
        />
      )}

      {fullscreenImage && (
        <ImageModal
          src={fullscreenImage.src}
          alt={fullscreenImage.alt}
          onClose={() => setFullscreenImage(null)}
        />
      )}
    </div>
  );
}
