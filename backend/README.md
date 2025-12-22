# Backend README

This folder contains the FastAPI backend used by the Markdown Reader app.

Quick start

```bash
cd backend
python3 -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
# Run normally
uvicorn main:app --reload --port 8000
```

Enable full-text search (optional)

Set the environment variable `ENABLE_SEARCH=1` before starting the server. Also set `MARKDOWN_ROOT` to point to the root of your markdown collection.

```bash
export ENABLE_SEARCH=1
export MARKDOWN_ROOT=/path/to/markdown/root
uvicorn main:app --reload --port 8000
```

If the Python build's SQLite lacks FTS5 support the server will log a message and fall back to the simple on-the-fly file-scan search.

Index location

When enabled the search database is stored at `<MARKDOWN_ROOT>/.search_index/search.db`.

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
