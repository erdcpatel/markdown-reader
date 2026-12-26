---
name: md-reader-dev
description: Project-specific conventions, commands, security rules, and verification workflow for developing and maintaining the Markdown Reader app (FastAPI + Python 3.13 + React 19 + Vite 8 + Tailwind 4).
---

# Markdown Reader Development Skill

Use this skill whenever making changes to `md-reader` (`github.com/erdcpatel/md-reader`).

## Architecture & Ports
- **Backend (`backend/`)**:
  - `main.py` — FastAPI server on port **`8765`**. Automatically serves prebuilt `frontend/dist/` so clients need only Python 3.13+.
  - `search_index.py` — SQLite FTS5 + BM25 full-text search index stored at `<MARKDOWN_ROOT>/.search_index/search.db`.
  - `watcher.py` — Debounced `watchdog` watcher syncing external `.md` creates/edits/renames/deletes into FTS5 and broadcasting SSE events.
  - Config: `MARKDOWN_ROOT` / `DOCS_DIR`, `ENABLE_SEARCH` (default `1`), `CORS_ORIGINS`.
- **Frontend (`frontend/`)**:
  - Vite **8** dev server on port **`5178`** (proxies `/api` → `http://127.0.0.1:8765`).
  - Tailwind CSS **4** via `@tailwindcss/vite` (no `tailwind.config.js` / `postcss.config.js`). Dark mode uses `@custom-variant dark (&:where(.dark, .dark *));`.
  - `frontend/dist/` is **tracked in Git** for zero-Node client checkouts.

## Workflow Steps
1. **Editing backend code**:
   - Preserve `os.path.realpath` + `os.path.normcase` + `os.path.commonpath` containment checks on all file/CRUD/asset/workspace routes.
   - Keep `backend/pyproject.toml` and `backend/requirements.txt` aligned (minimum Python **`>=3.13`**).
   - Run `python -m py_compile main.py search_index.py watcher.py && pytest -v` inside `backend/`.
2. **Editing frontend code**:
   - Use `HighlightedText` for search snippets (never raw HTML tags).
   - Keep Mermaid `securityLevel: 'strict'`.
   - Normalize path separators (`\` and `/`) for Windows & macOS compatibility.
   - Run `npm run build` inside `frontend/` and commit the updated `frontend/dist/`.
3. **Before pushing**:
   - Verify no runtime artifacts (`.search_index/`, `.pids/`, `logs/`, `node_modules/`) are staged.
   - Confirm GitHub Actions CI (`.github/workflows/ci.yml`) passes on the PR.
