# Markdown Reader

A modern, local-first Markdown documentation viewer and editor for **Windows & macOS** with multi-folder workspace switching, live BM25-ranked FTS5 search, a `⌘K` Command Palette, file CRUD, auto-sync, Mermaid diagrams, GFM, KaTeX math, Light/Dark mode, and Print/PDF export.

![MarkDesk](https://img.shields.io/badge/version-0.1.0-blue.svg)
[![PyPI](https://img.shields.io/pypi/v/markdesk)](https://pypi.org/project/markdesk/)
![License](https://img.shields.io/badge/license-MIT-green.svg)
![React](https://img.shields.io/badge/React-19.2.0-61DAFB?logo=react)
![FastAPI](https://img.shields.io/badge/FastAPI-Latest-009688?logo=fastapi)

## ✨ Features

- **Multi-Folder Workspaces**: Switch between separate local documentation folders (`~/notes`, `C:\docs`, project repos) from the header popover (`POST /api/workspace`) with a native **`Browse...`** picker (Finder on macOS, modern Explorer on Windows), **`Filter workspaces...`** search, **50-workspace** `localStorage` limit, duplicate-name parent hints, and one-click **`Clear inactive`**.
- **⌘K Command Palette & Live FTS5 Search**: Instant quick-open (with **Recent** files badge), BM25-ranked SQLite FTS5 full-text search, safe `<mark>` highlighting, heading context, line numbers, prefix matching, and **jump-to-match** pulse highlighting inside opened docs.
- **Smart Sidebar Explorer**: Instant client-side **`Filter files...`** filename/folder filtering (separate from `⌘K` content search) with auto-expanding matches, plus automatic hiding of folders that contain no `.md` files.
- **Live Auto-Sync (`watchdog` + SSE)**: Automatically updates the FTS5 index, refreshes the sidebar tree, and reloads open read-only tabs when `.md` files are created, edited, renamed, or deleted outside the app (VS Code, Finder, Windows Explorer, `git pull`). Dirty tabs show a warning toast instead of overwriting unsaved work.
- **Full File Management (CRUD)**: Create new `.md` files or folders, rename inline, and delete with a custom confirmation modal directly from the sidebar.
- **Rich Markdown Preview**:
  - **GitHub Flavored Markdown** (`remark-gfm`: tables, task lists, strikethrough, autolinks)
  - **Syntax Highlighting** (`rehype-highlight`) with language headers and one-click **Copy** buttons
  - **LaTeX Math** (`remark-math` + `rehype-katex`)
  - **Mermaid Diagrams** rendered with `securityLevel: 'strict'`, `suppressErrorRendering: true` (inline amber error card on invalid syntax so layout never breaks), copy-source button, and click-to-fullscreen modal
  - **Relative `.md` Link Navigation** (cross-platform `/` and `\` safe) & in-page `#anchor` scrolling
  - **On This Page Table of Contents** with scroll-spy navigation
  - **Document Meta Strip** with breadcrumb path, word count, reading time, **Copy MD**, and **Print / PDF** (`@media print`)
  - Safe local relative image serving via `/api/asset`
- **Split-View Editing & Session Persistence**: Monaco Editor synced with Light/Dark theme, `⌘S` save, dirty-tab dots, **Sonner** toasts, and persisted open tabs / active doc / recent files in `localStorage`.
- **Installable Desktop App (PWA)**: Ships a Web App Manifest, PNG icons (`192×192`, `512×512`, `apple-touch-icon`), and a service worker so Chrome, Edge, and Safari can install MarkDesk into its own standalone window (Dock / Taskbar). *(Note: the local Python server still needs to be running.)*

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `⌘K` / `Ctrl+K` | Open Command Palette / Full-text search |
| `⌘E` / `Ctrl+E` | Toggle Reader / Edit mode |
| `⌘S` / `Ctrl+S` | Save current file (in Edit mode) |
| `↑` / `↓` / `↵` | Navigate & open Command Palette results |
| `ESC` | Close Command Palette, modals, or fullscreen view |

## 🚀 Quick Start

### Prerequisites

- **Python 3.13+** (SQLite with FTS5 recommended; automatic fallback if unavailable)
- **Node.js 18+** and npm

### Install from PyPI (Recommended)

```bash
pip install markdesk

# Explore all features in a temporary interactive demo workspace
markdesk --demo

# Open your own markdown folder (defaults to current directory)
markdesk --docs /path/to/your/docs
```

*(Requires Python 3.13+. No Node.js or npm needed — the UI and demo docs are bundled inside the wheel.)*

#### CLI Options

| Flag | Description |
|---|---|
| `--demo` | Launch a temporary showcase workspace demonstrating all features |
| `--docs PATH` | Initial markdown documentation folder (defaults to current directory) |
| `--host HOST` | Host to bind (default: `127.0.0.1`) |
| `--port PORT` | Port to bind (default: `8765`) |
| `--no-browser` | Do not automatically open the browser |
| `--no-search` | Disable SQLite FTS5 indexing and use live file-scan |
| `--version` | Print installed `markdesk` version |

### Quickest Way (From Repo Checkout)

Works identically on **Windows, macOS, and Linux** (no Node.js required for normal mode):

```bash
# Install Python dependencies once
pip install -r backend/requirements.txt

# Start app (serves API + prebuilt frontend/dist) and open browser
python run.py

# Optional: start in a specific docs folder
python run.py --docs /path/to/your/docs

# Developer mode: start FastAPI (--reload) + Vite dev server together
python run.py --dev
```

### Client / Production Mode (No Node.js Needed)

The prebuilt `frontend/dist/` bundle is committed in the repo, so clients checking out the repository only need **Python 3.13+**:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 8765
```

FastAPI automatically detects and serves `frontend/dist/` at **`http://127.0.0.1:8765`** (no Node.js, `npm install`, or `npm run build` required).

### 1. Backend Setup & Run (Development)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
pip install -r requirements.txt

# Optionally set your initial docs folder (defaults to backend/docs)
export MARKDOWN_ROOT=/path/to/markdown/root
uvicorn main:app --host 127.0.0.1 --port 8765
```

FTS5 full-text search and the `watchdog` file watcher are **enabled by default** (`ENABLE_SEARCH=1`). The index lives at `<MARKDOWN_ROOT>/.search_index/search.db` (safe to delete anytime; rebuilds automatically). Set `ENABLE_SEARCH=0` to disable indexing and use live file-scan fallback.

### 2. Frontend Setup & Run

```bash
cd frontend
npm install
npm run dev
```

Open **`http://localhost:5178`** in your browser.

### Control Scripts

- **macOS / Linux**: `bash scripts/control.sh start:backend` / `start:frontend` / `status:backend` / `stop:backend`
- **Windows (PowerShell)**: `scripts/control.ps1`

## 📁 Project Structure

```text
markdesk/
├── pyproject.toml           # PyPI package config (markdesk, bundles frontend/dist)
├── run.py                   # Single cross-platform launcher (client & --dev modes)
├── src/markdesk/            # Installable Python package & `markdesk` CLI
├── AGENTS.md                # Coding-agent rules & verification checklist
├── .agents/skills/          # Repo-scoped agent development skill
├── .github/workflows/
│   ├── ci.yml               # GitHub Actions CI (Python 3.13 pytest + Vite 8 build)
│   └── release.yml          # TestPyPI & PyPI OIDC Trusted Publishing
├── backend/                 # Compatibility shims + sample docs + pytest suite
│   ├── main.py              # FastAPI server (CRUD, workspaces, search, SSE events, assets)
│   ├── search_index.py      # SQLite FTS5 + BM25 search indexer
│   ├── watcher.py           # Debounced watchdog file watcher
│   ├── requirements.txt     # Python dependencies (minimum safe floors)
│   ├── tests/               # pytest unit tests
│   └── docs/                # Sample markdown documentation
├── frontend/
│   ├── public/favicon.svg   # Custom Markdown Reader favicon
│   ├── src/
│   │   ├── App.jsx          # Main workspace, SSE sync, session persistence, workspace switcher
│   │   ├── components/
│   │   │   ├── CommandPalette.jsx  # ⌘K quick-open, Recent files & BM25 search modal
│   │   │   ├── Sidebar.jsx         # File tree, CRUD actions, inline filter & live status footer
│   │   │   ├── TabBar.jsx          # Multi-tab bar with dirty indicators
│   │   │   ├── Editor.jsx          # Monaco editor synced with theme & ⌘S save
│   │   │   ├── Preview.jsx         # GFM, KaTeX, highlighting, Mermaid, relative links & PDF
│   │   │   └── TableOfContents.jsx # Right-side "On This Page" outline
│   │   ├── utils/
│   │   │   ├── highlight.jsx       # Safe React <mark> text highlighter
│   │   │   └── markdown.js         # Tree flatten, link/asset resolution, slugify & TOC
│   │   └── index.css               # Tailwind, light/dark typography, pulse & print styles
│   ├── package.json
│   └── vite.config.js
└── scripts/
    ├── control.sh
    └── control.ps1
```

## 🔒 Security & Resilience

- **Path containment**: All file, CRUD, and asset APIs enforce strict containment inside the active workspace via `os.path.realpath`, `os.path.normcase`, and `os.path.commonpath`.
- **Safe rendering**: `react-markdown` escapes raw HTML by default, search snippets use safe React `<mark>` nodes, and Mermaid renders with `securityLevel: 'strict'`. Invalid Mermaid/KaTeX/Markdown degrades gracefully without crashing the app (`PreviewErrorBoundary`).
- **CORS**: Restricted to `http://localhost:5178,http://127.0.0.1:5178` by default (override via comma-separated `CORS_ORIGINS`).

## 🧪 Tests & Build

```bash
cd backend && pytest -v
cd frontend && npm run build
```

## 📝 License

Licensed under the MIT License — see [LICENSE](LICENSE).
