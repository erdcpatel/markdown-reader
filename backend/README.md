# Backend README

This folder contains the FastAPI backend used by the Markdown Reader app.

Quick start

```bash
cd backend
python3 -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
# Run normally
uvicorn main:app --reload --port 8765
```

## Environment Variables

- `MARKDOWN_ROOT` / `DOCS_DIR`: Root folder of your markdown collection (defaults to `backend/docs`).
- `ENABLE_SEARCH`: Enabled by default (`1`). Uses SQLite FTS5 with BM25 ranking; set to `0` to force live file-scan fallback.
- `CORS_ORIGINS`: Comma-separated allowed origins (defaults to `http://localhost:5178,http://127.0.0.1:5178,http://localhost:8765,http://127.0.0.1:8765`).

## API Endpoints

- `GET /api/status` — Returns `docs_root`, search engine availability, `watcher_active`, `indexed_files`, and `last_indexed_at`.
- `POST /api/workspace` — Switches the active workspace folder (validates readability for macOS TCC permissions).
- `POST /api/workspace/pick` — Opens the native OS folder dialog (Finder on macOS, modern Explorer `OpenFileDialog` on Windows, `zenity` on Linux).
- `POST /api/reindex` — Rebuilds the FTS5 index for `MARKDOWN_ROOT`.
- `GET /api/tree?path=...` — Returns nested `.md` directory tree (omits folders with no `.md` files).
- `GET /api/file?path=...` — Reads a markdown file with metadata (`word_count`, `reading_time_min`, `relative_path`, `modified_at`).
- `POST /api/file` — Saves a markdown file and incrementally updates the FTS5 index.
- `POST /api/create` — Creates a new `.md` file or folder inside `MARKDOWN_ROOT`.
- `POST /api/rename` — Safely renames a file or folder inside `MARKDOWN_ROOT` and syncs FTS5.
- `DELETE /api/file?path=...` — Deletes a file or folder inside `MARKDOWN_ROOT` and removes it from FTS5.
- `GET /api/events` — Server-Sent Events (SSE) stream pushing live file/tree updates to the browser.
- `GET /api/asset?path=...` — Safely serves relative image assets inside `MARKDOWN_ROOT` (`.png`, `.jpg`, `.jpeg`, `.gif`, `.webp`, `.svg`).
- `GET /api/search?q=...&path=...` — BM25-ranked FTS5 search with plain-text snippets, `line`, `heading`, and `highlights` (falls back to file-scan if FTS5 is unavailable).

## Index Location

When enabled, the search database is stored at `<MARKDOWN_ROOT>/.search_index/search.db`.

Control scripts

From the project root you can use the POSIX script to start/stop/status the backend and frontend (macOS / Linux):

```bash
bash scripts/control.sh start:backend
bash scripts/control.sh status:backend
bash scripts/control.sh stop:backend
```

Windows users can use `scripts/control.ps1` from PowerShell.

Running tests

```bash
# from backend/
. .venv/bin/activate
pytest -q
```
