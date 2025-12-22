import React, { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import mermaid from 'mermaid';
import { X, Maximize2 } from 'lucide-react';

mermaid.initialize({
    startOnLoad: false,
    theme: 'default',
    securityLevel: 'loose',
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
});

// Image Fullscreen Modal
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
            className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center p-4"
            onClick={onClose}
        >
            <button
                onClick={onClose}
                className="absolute top-4 right-4 p-2 bg-white bg-opacity-20 hover:bg-opacity-30 rounded-full text-white transition-all"
            >
                <X size={24} />
            </button>
            <img
                src={src}
                alt={alt}
                className="max-w-full max-h-full object-contain"
                onClick={(e) => e.stopPropagation()}
            />
        </div>
    );
};

const MermaidBlock = ({ code, onImageClick }) => {
    const ref = useRef(null);
    const [svg, setSvg] = useState('');

    useEffect(() => {
        if (code && ref.current) {
            const id = 'mermaid-' + Math.random().toString(36).substr(2, 9);
            mermaid.render(id, code)
                .then(({ svg }) => setSvg(svg))
                .catch((e) => {
                    console.error("Mermaid error:", e);
                    setSvg(`<div style="color:red; padding: 20px; background: #fee; border-radius: 4px;">Failed to render diagram</div>`);
                });
        }
    }, [code]);

    const handleClick = () => {
        // Convert SVG to data URL for fullscreen viewing
        if (ref.current) {
            const svgElement = ref.current.querySelector('svg');
            if (svgElement) {
                const serializer = new XMLSerializer();
                const svgString = serializer.serializeToString(svgElement);
                const svgDataUrl = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgString)));
                onImageClick({ src: svgDataUrl, alt: 'Mermaid Diagram' });
            }
        }
    };

    return (
        <div className="mermaid-diagram my-6 p-4 bg-slate-50 rounded-lg border border-slate-200 cursor-pointer hover:shadow-lg transition-all group relative">
            <div
                className="w-full h-full"
                ref={ref}
                dangerouslySetInnerHTML={{ __html: svg }}
                onClick={handleClick}
            />
            <div className="absolute top-2 right-2 p-2 bg-black bg-opacity-50 hover:bg-opacity-70 rounded-lg text-white opacity-0 group-hover:opacity-100 transition-all pointer-events-none">
                <Maximize2 size={16} />
            </div>
        </div>
    );
};

export default function Preview({ content }) {
    const [fullscreenImage, setFullscreenImage] = useState(null);

    // Simple Error Boundary to avoid blank screen when markdown rendering throws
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

        render() {
            if (this.state.hasError) {
                return (
                    <div className="p-6 bg-red-50 rounded border border-red-200 text-red-700">
                        <h3 className="font-semibold mb-2">Failed to render preview</h3>
                        <pre className="whitespace-pre-wrap text-sm">{String(this.state.error)}</pre>
                    </div>
                );
            }
            return this.props.children;
        }
    }

    const components = {
        code({ node, inline, className, children, ...props }) {
            const match = /language-(\w+)/.exec(className || '');
            const isMermaid = match && match[1] === 'mermaid';

            const text = String(children).trim();
            const looksLikeMermaid =
                text.startsWith('graph ') ||
                text.startsWith('flowchart ') ||
                text.startsWith('sequenceDiagram') ||
                text.startsWith('classDiagram') ||
                text.startsWith('stateDiagram') ||
                text.startsWith('erDiagram') ||
                text.startsWith('gantt') ||
                text.startsWith('pie ') ||
                text.startsWith('gitGraph');

            if (!inline && (isMermaid || looksLikeMermaid)) {
                return <MermaidBlock code={text} onImageClick={setFullscreenImage} />;
            }

            return (
                <code className={className} {...props}>
                    {children}
                </code>
            );
        },
        img({ src, alt, ...props }) {
            return (
                <div className="relative inline-block group my-4">
                    <img
                        src={src}
                        alt={alt}
                        className="max-w-full h-auto rounded-lg border border-gray-200 cursor-pointer transition-all hover:shadow-lg"
                        onClick={() => setFullscreenImage({ src, alt })}
                        {...props}
                    />
                    <button
                        onClick={() => setFullscreenImage({ src, alt })}
                        className="absolute top-2 right-2 p-2 bg-black bg-opacity-50 hover:bg-opacity-70 rounded-lg text-white opacity-0 group-hover:opacity-100 transition-all"
                        title="View fullscreen"
                    >
                        <Maximize2 size={16} />
                    </button>
                </div>
            );
        }
    };

    return (
        <div className="h-full w-full px-12 py-8 overflow-auto bg-white markdown-body">
            <div className="max-w-4xl mx-auto">
                <PreviewErrorBoundary>
                    <ReactMarkdown components={components}>
                        {content}
                    </ReactMarkdown>
                </PreviewErrorBoundary>
            </div>

            {fullscreenImage && (
                <ImageModal
                    src={fullscreenImage.src}
                    alt={fullscreenImage.alt}
                    onClose={() => setFullscreenImage(null)}
                />
            )}

            <style>{`
        .markdown-body { 
            font-family: Inter, system-ui, -apple-system, sans-serif; 
            color: #1e293b;
            line-height: 1.7;
        }
        .markdown-body h1 { 
            font-size: 2.25rem; 
            font-weight: 800; 
            border-bottom: 2px solid #e2e8f0; 
            padding-bottom: 0.5rem; 
            color: #0f172a; 
            margin-top: 2rem;
            margin-bottom: 1rem;
        }
        .markdown-body h2 { 
            font-size: 1.875rem; 
            font-weight: 700; 
            border-bottom: 1px solid #e2e8f0; 
            padding-bottom: 0.4rem; 
            color: #1e293b; 
            margin-top: 1.75rem;
            margin-bottom: 0.875rem;
        }
        .markdown-body h3 { 
            font-size: 1.5rem; 
            font-weight: 600; 
            color: #334155; 
            margin-top: 1.5rem;
            margin-bottom: 0.75rem;
        }
        .markdown-body h4 { 
            font-size: 1.25rem; 
            font-weight: 600; 
            color: #475569;
            margin-top: 1.25rem;
            margin-bottom: 0.625rem;
        }
        .markdown-body p { 
            margin-bottom: 1.25rem; 
            line-height: 1.75; 
        }
        .markdown-body code { 
            background: #f1f5f9; 
            padding: 3px 6px; 
            border-radius: 4px; 
            font-family: "SF Mono", Monaco, "Cascadia Code", monospace; 
            font-size: 0.875em;
            color: #e11d48;
            font-weight: 500;
        }
        .markdown-body pre { 
            background: #1e293b; 
            padding: 1.25rem; 
            border-radius: 8px; 
            overflow: auto; 
            border: 1px solid #334155; 
            margin: 1.5rem 0;
        }
        .markdown-body pre code { 
            background: transparent; 
            padding: 0; 
            color: #e2e8f0;
            font-weight: 400;
        }
        .markdown-body blockquote { 
            border-left: 4px solid #3b82f6; 
            padding-left: 1.25rem; 
            color: #64748b; 
            font-style: italic;
            margin: 1.5rem 0;
            background: #f8fafc;
            padding: 1rem 1.25rem;
            border-radius: 0 4px 4px 0;
        }
        .markdown-body ul, .markdown-body ol {
            margin-bottom: 1.25rem;
            padding-left: 2rem;
        }
        .markdown-body li {
            margin-bottom: 0.5rem;
        }
        .markdown-body table {
            border-collapse: collapse;
            width: 100%;
            margin: 1.5rem 0;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            overflow: hidden;
        }
        .markdown-body th {
            background: #f8fafc;
            padding: 0.75rem;
            text-align: left;
            font-weight: 600;
            color: #1e293b;
            border-bottom: 2px solid #e2e8f0;
        }
        .markdown-body td {
            padding: 0.75rem;
            border-bottom: 1px solid #f1f5f9;
        }
        .markdown-body a {
            color: #3b82f6;
            text-decoration: none;
            border-bottom: 1px solid transparent;
            transition: border-color 0.2s;
        }
        .markdown-body a:hover {
            border-bottom-color: #3b82f6;
        }
        .markdown-body hr {
            border: none;
            border-top: 2px solid #e2e8f0;
            margin: 2rem 0;
        }
        .mermaid-diagram svg {
            max-width: 100%;
            height: auto;
        }
      `}</style>
        </div>
    );
}
