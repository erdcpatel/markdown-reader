import asyncio
import json
import os
import platform
import re
import shutil
import subprocess
import threading
import time
from typing import List, Optional

from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

# Configure docs root via MARKDOWN_ROOT or DOCS_DIR; default to local ./docs
_env_docs = os.environ.get("MARKDOWN_ROOT") or os.environ.get("DOCS_DIR")
if _env_docs:
    DOCS_DIR = os.path.abspath(_env_docs)
else:
    DOCS_DIR = os.path.abspath("docs")
    os.makedirs(DOCS_DIR, exist_ok=True)

DOCS_DIR_CANONICAL = os.path.normcase(os.path.realpath(DOCS_DIR))

# Enable SQLite FTS5 search index by default (set ENABLE_SEARCH=0 to disable)
SEARCH_ENABLED = str(os.environ.get("ENABLE_SEARCH", "1")).lower() in ("1", "true", "yes")
searcher = None
watcher = None
_main_loop: Optional[asyncio.AbstractEventLoop] = None
_event_subscribers: List[asyncio.Queue] = []
_subscribers_lock = threading.Lock()


def _broadcast_event(event_type: str, path: str = "") -> None:
    """Thread-safe broadcast to all connected SSE clients."""
    payload = {"type": event_type, "path": path, "timestamp": time.time()}
    with _subscribers_lock:
        queues = list(_event_subscribers)
    if not queues:
        return
    loop = _main_loop
    for q in queues:
        try:
            if loop and not loop.is_closed():
                loop.call_soon_threadsafe(q.put_nowait, payload)
        except Exception:
            pass


@asynccontextmanager
async def lifespan(app: FastAPI):
    global watcher, _main_loop
    _main_loop = asyncio.get_running_loop()
    if SEARCH_ENABLED and searcher and getattr(searcher, "available", False):
        try:
            try:
                from .watcher import MarkdownWatcher
            except Exception:
                from watcher import MarkdownWatcher

            w = MarkdownWatcher(DOCS_DIR, searcher, on_event=_broadcast_event)
            if w.start():
                watcher = w
                print(f"MarkdownWatcher active on {DOCS_DIR}")
        except Exception as e:
            print("Could not start MarkdownWatcher:", e)
    yield
    if watcher:
        watcher.stop()
        watcher = None


from markdesk import __version__

app = FastAPI(title="MarkDesk API", version=__version__, lifespan=lifespan)

# Tighten CORS origins (override with comma-separated CORS_ORIGINS if needed)
_cors_env = os.environ.get(
    "CORS_ORIGINS",
    "http://localhost:5178,http://127.0.0.1:5178,http://localhost:8765,http://127.0.0.1:8765",
)
ALLOWED_ORIGINS = [origin.strip() for origin in _cors_env.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

if SEARCH_ENABLED:
    try:
        try:
            from .search_index import create_index_for_docs_root
        except Exception:
            from search_index import create_index_for_docs_root

        searcher = create_index_for_docs_root(DOCS_DIR)
        if searcher and searcher.available:
            t = threading.Thread(target=lambda: searcher.build_index(DOCS_DIR), daemon=True)
            t.start()
        else:
            print("Search indexer not available; falling back to file-scan search.")
    except Exception as e:
        print("Could not initialize search_index module:", e)
        searcher = None

_IGNORE_DIRS = {"venv", ".venv", "__pycache__", "node_modules", "dist", "build", ".git"}
_ALLOWED_ASSET_EXTS = {".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg"}
_HEADING_RE = re.compile(r"^\s{0,3}#{1,6}\s+(.+?)\s*$")
_TOKEN_RE = re.compile(r"[A-Za-z0-9_]+")


class FileContent(BaseModel):
    path: str
    content: str


class CreateEntryRequest(BaseModel):
    path: str
    type: str = "file"  # "file" or "directory"
    content: Optional[str] = None


class RenameEntryRequest(BaseModel):
    old_path: str
    new_name: str


class WorkspaceRequest(BaseModel):
    path: str


def resolve_path(path: Optional[str]) -> str:
    """Resolve a path and enforce strict containment inside DOCS_DIR."""
    docs_root = DOCS_DIR_CANONICAL

    if not path:
        return os.path.realpath(DOCS_DIR)

    if os.path.isabs(path):
        candidate = os.path.realpath(path)
    else:
        candidate = os.path.realpath(os.path.join(DOCS_DIR, path))

    candidate_norm = os.path.normcase(os.path.normpath(candidate))

    try:
        common = os.path.commonpath([docs_root, candidate_norm])
    except ValueError:
        raise HTTPException(status_code=403, detail="Access outside docs root is forbidden")

    if common != docs_root:
        raise HTTPException(status_code=403, detail="Access outside docs root is forbidden")

    return candidate


def _file_metadata(file_path: str, content: str) -> dict:
    stat = os.stat(file_path)
    words = len(content.split())
    reading_time_min = max(1, round(words / 200)) if words else 1
    rel_path = os.path.relpath(file_path, os.path.realpath(DOCS_DIR))
    return {
        "name": os.path.basename(file_path),
        "path": file_path,
        "relative_path": rel_path,
        "size": stat.st_size,
        "modified_at": stat.st_mtime,
        "word_count": words,
        "reading_time_min": reading_time_min,
    }


def get_directory_structure(rootdir: str) -> List[dict]:
    """Nested folder structure containing only .md files and non-empty folders."""
    structure: List[dict] = []
    try:
        entries = sorted(os.scandir(rootdir), key=lambda e: (not e.is_dir(), e.name.lower()))
        for entry in entries:
            if entry.name.startswith(".") or entry.name in _IGNORE_DIRS:
                continue

            if entry.is_dir():
                children = get_directory_structure(entry.path)
                if children:
                    structure.append(
                        {
                            "name": entry.name,
                            "path": entry.path,
                            "relative_path": os.path.relpath(entry.path, os.path.realpath(DOCS_DIR)),
                            "type": "directory",
                            "children": children,
                        }
                    )
            elif entry.name.lower().endswith(".md"):
                structure.append(
                    {
                        "name": entry.name,
                        "path": entry.path,
                        "relative_path": os.path.relpath(entry.path, os.path.realpath(DOCS_DIR)),
                        "type": "file",
                    }
                )
    except PermissionError:
        pass
    return structure


def search_markdown_files(root_dir: str, query: str, limit: int = 50) -> List[dict]:
    """Fallback file-scan search returning the same schema as SearchIndex.search."""
    results: List[dict] = []
    q = query.strip().lower()
    terms = list(dict.fromkeys(_TOKEN_RE.findall(q))) or [q]

    for root, dirs, files in os.walk(root_dir):
        dirs[:] = [d for d in dirs if not (d.startswith(".") or d in _IGNORE_DIRS)]

        for file in files:
            if not file.lower().endswith(".md"):
                continue
            file_path = os.path.join(root, file)
            try:
                current_heading: Optional[str] = None
                with open(file_path, "r", encoding="utf-8") as f:
                    for i, line in enumerate(f):
                        h_match = _HEADING_RE.match(line)
                        if h_match:
                            current_heading = h_match.group(1).strip()

                        if q in line.lower() or all(t in line.lower() for t in terms):
                            snippet = line.strip()
                            if len(snippet) > 180:
                                snippet = snippet[:177].rstrip() + "..."
                            results.append(
                                {
                                    "path": os.path.abspath(file_path),
                                    "name": file,
                                    "line": i + 1,
                                    "heading": current_heading,
                                    "snippet": snippet,
                                    "highlights": terms,
                                    "score": 1.0,
                                    "source": "scan",
                                }
                            )
                            break
                if len(results) >= limit:
                    return results
            except Exception as e:
                print(f"Error searching file {file_path}: {e}")
    return results


@app.get("/api/status")
def get_status():
    """Expose docs root and search engine health for the UI."""
    idx_stats = searcher.stats() if searcher else {"available": False, "indexed_files": 0, "last_indexed_at": None}
    return {
        "docs_root": os.path.realpath(DOCS_DIR),
        "search_enabled": SEARCH_ENABLED,
        "fts5_available": idx_stats["available"],
        "watcher_active": bool(watcher and watcher.active),
        "indexed_files": idx_stats["indexed_files"],
        "last_indexed_at": idx_stats["last_indexed_at"],
    }


@app.post("/api/workspace")
def switch_workspace(req: WorkspaceRequest):
    """Switch the active docs root to another local folder (Windows/macOS safe)."""
    global DOCS_DIR, DOCS_DIR_CANONICAL, searcher, watcher

    raw = (req.path or "").strip()
    if not raw:
        raise HTTPException(status_code=400, detail="Folder path is required")

    candidate = os.path.abspath(os.path.expanduser(raw))
    if not os.path.exists(candidate):
        raise HTTPException(status_code=404, detail="Folder does not exist")
    if not os.path.isdir(candidate):
        raise HTTPException(status_code=400, detail="Path is not a directory")

    # Verify read permission before switching (catches macOS TCC blocks on ~/Downloads, ~/Documents, etc.)
    try:
        with os.scandir(candidate):
            pass
    except PermissionError:
        detail = (
            f"Permission denied accessing '{candidate}'. "
            "On macOS, grant access to your terminal app in System Settings → Privacy & Security → Files and Folders."
        )
        raise HTTPException(status_code=403, detail=detail)

    # Stop previous watcher cleanly
    if watcher:
        try:
            watcher.stop()
        except Exception:
            pass
        watcher = None

    DOCS_DIR = os.path.realpath(candidate)
    DOCS_DIR_CANONICAL = os.path.normcase(DOCS_DIR)

    # Re-initialize FTS5 search index for the new workspace
    searcher = None
    if SEARCH_ENABLED:
        try:
            try:
                from .search_index import create_index_for_docs_root
            except Exception:
                from search_index import create_index_for_docs_root

            new_searcher = create_index_for_docs_root(DOCS_DIR)
            if new_searcher and new_searcher.available:
                searcher = new_searcher
                threading.Thread(target=lambda: searcher.build_index(DOCS_DIR), daemon=True).start()
        except Exception as e:
            print("Failed to initialize search index for new workspace:", e)

        if searcher and getattr(searcher, "available", False):
            try:
                try:
                    from .watcher import MarkdownWatcher
                except Exception:
                    from watcher import MarkdownWatcher

                w = MarkdownWatcher(DOCS_DIR, searcher, on_event=_broadcast_event)
                if w.start():
                    watcher = w
            except Exception as e:
                print("Failed to restart MarkdownWatcher:", e)

    _broadcast_event("tree_changed", DOCS_DIR)
    return {
        "status": "success",
        "docs_root": DOCS_DIR,
        "fts5_available": bool(searcher and getattr(searcher, "available", False)),
        "watcher_active": bool(watcher and watcher.active),
    }


def _open_native_folder_picker() -> Optional[str]:
    """Open native OS folder dialog (Finder on macOS, Explorer on Windows)."""
    system = platform.system()
    if system == "Darwin":
        script = 'POSIX path of (choose folder with prompt "Select Markdown Docs Folder")'
        res = subprocess.run(["osascript", "-e", script], capture_output=True, text=True, check=False)
        if res.returncode != 0:
            return None
        return res.stdout.strip() or None
    if system == "Windows":
        ps_script = (
            "Add-Type -AssemblyName System.Windows.Forms; "
            "$d = New-Object System.Windows.Forms.OpenFileDialog; "
            "$d.Title = 'Select Markdown Docs Folder'; "
            "$d.Filter = 'Folders|*.none'; "
            "$d.CheckFileExists = $false; "
            "$d.CheckPathExists = $true; "
            "$d.ValidateNames = $false; "
            "$d.DereferenceLinks = $true; "
            "$d.FileName = 'Select Folder'; "
            "if ($d.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) { "
            "Write-Output ([System.IO.Path]::GetDirectoryName($d.FileName)) "
            "}"
        )
        res = subprocess.run(
            ["powershell", "-NoProfile", "-Command", ps_script],
            capture_output=True,
            text=True,
            check=False,
        )
        if res.returncode != 0:
            return None
        return res.stdout.strip() or None
    if shutil.which("zenity"):
        res = subprocess.run(
            ["zenity", "--file-selection", "--directory", "--title=Select Markdown Docs Folder"],
            capture_output=True,
            text=True,
            check=False,
        )
        if res.returncode != 0:
            return None
        return res.stdout.strip() or None
    raise HTTPException(
        status_code=501,
        detail="Native folder picker is unavailable on this OS. Please enter the folder path manually.",
    )


@app.post("/api/workspace/pick")
def pick_workspace_folder():
    """Launch the native OS folder browser and return the chosen path."""
    selected = _open_native_folder_picker()
    if not selected:
        return {"status": "cancelled", "path": None}
    return {"status": "selected", "path": selected}


@app.post("/api/reindex")
def reindex():
    """Rebuild the FTS5 search index for the configured docs root."""
    if not (SEARCH_ENABLED and searcher and getattr(searcher, "available", False)):
        return {"status": "skipped", "detail": "FTS5 search index is not enabled or unavailable."}
    ok = searcher.build_index(DOCS_DIR)
    if not ok:
        raise HTTPException(status_code=500, detail="Failed to rebuild search index")
    return {"status": "success", **searcher.stats()}


@app.get("/api/tree")
def get_tree(path: Optional[str] = None):
    """Return directory structure rooted at `path` or the configured docs root."""
    root = resolve_path(path) if path else os.path.realpath(DOCS_DIR)
    if not os.path.exists(root):
        raise HTTPException(status_code=404, detail="Root path not found")
    return get_directory_structure(root)


@app.get("/api/file")
def read_file(path: str):
    file_path = resolve_path(path)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="File not found")
    try:
        with open(file_path, "r", encoding="utf-8") as f:
            content = f.read()
        return {"content": content, **_file_metadata(file_path, content)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/file")
def save_file(file: FileContent):
    file_path = resolve_path(file.path)
    try:
        os.makedirs(os.path.dirname(file_path), exist_ok=True)
        with open(file_path, "w", encoding="utf-8") as f:
            f.write(file.content)
        if SEARCH_ENABLED and searcher and getattr(searcher, "available", False):
            try:
                searcher.update_file(file_path, os.path.basename(file_path), file.content)
            except Exception:
                pass
        return {"status": "success", **_file_metadata(file_path, file.content)}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/asset")
def read_asset(path: str = Query(..., description="Path to an image asset within DOCS_DIR")):
    asset_path = resolve_path(path)
    ext = os.path.splitext(asset_path)[1].lower()
    if ext not in _ALLOWED_ASSET_EXTS:
        raise HTTPException(status_code=403, detail="Unsupported asset type")
    if not os.path.exists(asset_path):
        raise HTTPException(status_code=404, detail="Asset not found")
    return FileResponse(asset_path)


@app.get("/api/search")
async def search(q: str, path: Optional[str] = None):
    """Search markdown files using BM25-ranked FTS5 when available, else file-scan."""
    if not q or len(q.strip()) < 2:
        return []

    search_root = resolve_path(path) if path else os.path.realpath(DOCS_DIR)

    if SEARCH_ENABLED and searcher and getattr(searcher, "available", False):
        try:
            results = searcher.search(q, root_prefix=search_root)
            if results:
                return results
        except Exception as e:
            print("Indexed search failed, falling back to file-scan:", e)

    return search_markdown_files(search_root, q)


def _validate_entry_name(name: str) -> str:
    cleaned = (name or "").strip()
    if not cleaned or cleaned in (".", ".."):
        raise HTTPException(status_code=400, detail="Invalid file or folder name")
    if "/" in cleaned or "\\" in cleaned or any(ch in cleaned for ch in '<>:"|?*'):
        raise HTTPException(status_code=400, detail="Name contains invalid path characters")
    return cleaned


@app.post("/api/create")
def create_entry(req: CreateEntryRequest):
    """Create a new markdown file or folder inside DOCS_DIR."""
    entry_type = req.type.lower()
    if entry_type not in ("file", "directory"):
        raise HTTPException(status_code=400, detail="type must be 'file' or 'directory'")

    rel_or_abs = req.path.strip().replace("\\", "/")
    if entry_type == "file" and not rel_or_abs.lower().endswith(".md"):
        rel_or_abs = f"{rel_or_abs}.md"

    target = resolve_path(rel_or_abs)
    if os.path.exists(target):
        raise HTTPException(status_code=409, detail="An entry with that name already exists")

    try:
        if entry_type == "directory":
            os.makedirs(target, exist_ok=False)
            _broadcast_event("tree_changed", target)
            return {
                "status": "success",
                "type": "directory",
                "name": os.path.basename(target),
                "path": target,
                "relative_path": os.path.relpath(target, os.path.realpath(DOCS_DIR)),
            }

        os.makedirs(os.path.dirname(target), exist_ok=True)
        title = os.path.splitext(os.path.basename(target))[0].replace("-", " ").replace("_", " ").title()
        content = req.content if req.content is not None else f"# {title}\n\n"
        with open(target, "w", encoding="utf-8") as f:
            f.write(content)
        if SEARCH_ENABLED and searcher and getattr(searcher, "available", False):
            try:
                searcher.update_file(target, os.path.basename(target), content)
            except Exception:
                pass
        _broadcast_event("file_changed", target)
        return {"status": "success", "type": "file", "content": content, **_file_metadata(target, content)}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/rename")
def rename_entry(req: RenameEntryRequest):
    """Rename a file or folder inside DOCS_DIR (cross-platform Windows/macOS safe)."""
    old_path = resolve_path(req.old_path)
    if os.path.normcase(old_path) == DOCS_DIR_CANONICAL:
        raise HTTPException(status_code=400, detail="Cannot rename docs root")
    if not os.path.exists(old_path):
        raise HTTPException(status_code=404, detail="Entry not found")

    is_dir = os.path.isdir(old_path)
    new_name = _validate_entry_name(req.new_name)
    if not is_dir and not new_name.lower().endswith(".md"):
        new_name = f"{new_name}.md"

    new_path = resolve_path(os.path.join(os.path.dirname(old_path), new_name))
    if os.path.exists(new_path) and os.path.normcase(new_path) != os.path.normcase(old_path):
        raise HTTPException(status_code=409, detail="Target name already exists")

    try:
        os.rename(old_path, new_path)
        if SEARCH_ENABLED and searcher and getattr(searcher, "available", False):
            try:
                if is_dir:
                    searcher.build_index(DOCS_DIR)
                else:
                    searcher.remove_file(old_path)
                    with open(new_path, "r", encoding="utf-8") as f:
                        searcher.update_file(new_path, os.path.basename(new_path), f.read())
            except Exception:
                pass
        _broadcast_event("tree_changed", new_path)
        return {
            "status": "success",
            "old_path": old_path,
            "new_path": new_path,
            "name": os.path.basename(new_path),
            "relative_path": os.path.relpath(new_path, os.path.realpath(DOCS_DIR)),
            "type": "directory" if is_dir else "file",
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.delete("/api/file")
def delete_entry(path: str = Query(..., description="Path to file or folder inside DOCS_DIR")):
    """Delete a file or folder inside DOCS_DIR."""
    target = resolve_path(path)
    if os.path.normcase(target) == DOCS_DIR_CANONICAL:
        raise HTTPException(status_code=400, detail="Cannot delete docs root")
    if not os.path.exists(target):
        raise HTTPException(status_code=404, detail="Entry not found")

    is_dir = os.path.isdir(target)
    try:
        if is_dir:
            shutil.rmtree(target)
        else:
            os.remove(target)
        if SEARCH_ENABLED and searcher and getattr(searcher, "available", False):
            try:
                if is_dir:
                    searcher.build_index(DOCS_DIR)
                else:
                    searcher.remove_file(target)
            except Exception:
                pass
        _broadcast_event("file_deleted", target)
        return {"status": "success", "path": target, "type": "directory" if is_dir else "file"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/events")
async def stream_events(request: Request):
    """Server-Sent Events stream pushing live doc/tree updates to connected browsers."""
    queue: asyncio.Queue = asyncio.Queue(maxsize=100)
    with _subscribers_lock:
        _event_subscribers.append(queue)

    async def event_generator():
        try:
            yield f"data: {json.dumps({'type': 'connected'})}\n\n"
            while True:
                if await request.is_disconnected():
                    break
                try:
                    event = await asyncio.wait_for(queue.get(), timeout=20.0)
                    yield f"data: {json.dumps(event)}\n\n"
                except asyncio.TimeoutError:
                    # Keep-alive comment
                    yield ": ping\n\n"
        finally:
            with _subscribers_lock:
                if queue in _event_subscribers:
                    _event_subscribers.remove(queue)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "Connection": "keep-alive"},
    )


# Locate prebuilt UI: bundled wheel dist/ first, then repo-checkout frontend/dist/
_BUNDLED_DIST = os.path.abspath(os.path.join(os.path.dirname(__file__), "dist"))
_CHECKOUT_DIST = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "frontend", "dist"))
_FRONTEND_DIST = _BUNDLED_DIST if os.path.isdir(_BUNDLED_DIST) else _CHECKOUT_DIST
if os.path.isdir(_FRONTEND_DIST):
    _assets_dir = os.path.join(_FRONTEND_DIST, "assets")
    if os.path.isdir(_assets_dir):
        app.mount("/assets", StaticFiles(directory=_assets_dir), name="assets")

    @app.get("/{full_path:path}")
    def serve_frontend(full_path: str):
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API endpoint not found")
        if full_path:
            candidate = os.path.realpath(os.path.join(_FRONTEND_DIST, full_path))
            dist_norm = os.path.normcase(os.path.realpath(_FRONTEND_DIST))
            cand_norm = os.path.normcase(candidate)
            try:
                if os.path.commonpath([dist_norm, cand_norm]) == dist_norm and os.path.isfile(candidate):
                    return FileResponse(candidate)
            except ValueError:
                pass
        return FileResponse(os.path.join(_FRONTEND_DIST, "index.html"))


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8765)
