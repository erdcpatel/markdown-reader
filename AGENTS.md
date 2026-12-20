# AGENTS.md — Markdown Reader

Best-practice guidelines for AI coding agents working in this repository.

## Project Overview
- **Local-first Markdown documentation viewer & editor** (Windows & macOS compatible).
- **Backend**: Python **3.13+**, FastAPI, Uvicorn, SQLite FTS5 (BM25 ranking), `watchdog` file watcher, SSE live updates (`/api/events`).
- **Frontend**: React **19**, Vite **8** (Rolldown), Tailwind CSS **4** (`@tailwindcss/vite`), Monaco Editor, Mermaid (`securityLevel: 'strict'`), `react-markdown` + `remark-gfm` + `remark-math` + `rehype-katex` + `rehype-highlight`, Sonner toasts.
- **Ports**: Backend **`8765`** (serves both API and prebuilt `frontend/dist/`), Frontend dev **`5178`** (proxies `/api` → `127.0.0.1:8765`). Do **not** revert to `8000` or `8080`.

## Critical Rules
1. **Commit `frontend/dist/`**: Clients run directly from a Git checkout with Python 3.13 only (no Node.js/npm). Whenever you change anything in `frontend/src/`, `frontend/index.html`, or `frontend/public/`, always run `cd frontend && npm run build` and include `frontend/dist/` in the commit.
2. **Cross-platform paths (Windows & macOS)**: Always use `os.path.realpath`, `os.path.normcase`, and `os.path.commonpath` in the backend, and normalize `\` / `/` separators in frontend path helpers (`frontend/src/utils/markdown.js`).
3. **Security & safe rendering**:
   - Keep strict path containment inside the active `DOCS_DIR` on every file, CRUD, workspace, and asset endpoint.
   - Never inject raw HTML (`dangerouslySetInnerHTML`) for search snippets — use `HighlightedText` (`frontend/src/utils/highlight.jsx`).
   - Keep Mermaid at `securityLevel: 'strict'` and do not add `rehype-raw`.
   - Keep CORS restricted via `CORS_ORIGINS`.
4. **Tailwind CSS v4**: There is no `tailwind.config.js` or `postcss.config.js`. Keep `@import "tailwindcss";` and `@custom-variant dark (&:where(.dark, .dark *));` in `frontend/src/index.css`.
5. **Dependencies**: Keep minimum floors in sync between `backend/pyproject.toml` and `backend/requirements.txt`.

## Verification Checklist
Before committing/opening a PR:
```bash
# Backend syntax & tests
cd backend && python -m py_compile main.py search_index.py watcher.py && pytest -v

# Frontend production build (updates committed dist/)
cd frontend && npm run build
```
- Never commit runtime artifacts (`.search_index/`, `.pids/`, `logs/`, `__pycache__/`, `.pytest_cache/`, `node_modules/`).
- When validating UI changes, check Light Mode, Dark Mode, `⌘K` Command Palette, and zero console/network errors.
