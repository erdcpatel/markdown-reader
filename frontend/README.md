# Markdown Reader Frontend

React 19 + Vite + Tailwind CSS frontend for **Markdown Reader**.

## Scripts

```bash
npm install
npm run dev      # Dev server on http://localhost:5178 (proxies /api -> 127.0.0.1:8765)
npm run build    # Production build to dist/
npm run lint     # ESLint check
```

## Key Features

- Global **`⌘K` / `Ctrl+K` Command Palette** for quick-open & BM25 full-text search with safe `<mark>` highlighting, heading badges, and line numbers
- **Light / Dark theme** persisted in `localStorage` (synced with Mermaid & Monaco)
- **Rich Markdown Preview**: GFM (`remark-gfm`), KaTeX math (`remark-math` + `rehype-katex`), syntax highlighting (`rehype-highlight`) with copy buttons, strict Mermaid rendering, fullscreen image/diagram modal, and right-side **On This Page** TOC with scroll spy
- **Split-view Monaco Editor** with `⌘S` / `Ctrl+S` save and dirty-tab indicators
- **Sonner** toast notifications
