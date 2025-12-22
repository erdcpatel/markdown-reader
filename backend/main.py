from fastapi import FastAPI, HTTPException, Body
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import os
import glob
import threading
from typing import List, Optional

app = FastAPI()

# Make the docs root configurable via environment variable `MARKDOWN_ROOT` or `DOCS_DIR`.
# If not provided, fall back to a sensible default `docs` inside the project.
_env_docs = os.environ.get("MARKDOWN_ROOT") or os.environ.get("DOCS_DIR")
_test_fallback = "/Users/dhavalpatel/.gemini/antigravity/scratch/markdown_reader_v2"
if _env_docs:
    DOCS_DIR = os.path.abspath(_env_docs)
elif os.path.exists(_test_fallback):
    # For local testing (per request), prefer this path if it exists.
    DOCS_DIR = os.path.abspath(_test_fallback)
else:
    DOCS_DIR = os.path.abspath("docs")
    if not os.path.exists(DOCS_DIR):
        os.makedirs(DOCS_DIR)

# Canonical docs root for containment checks (handles Windows case-insensitive paths)
DOCS_DIR_CANONICAL = os.path.normcase(os.path.realpath(DOCS_DIR))

# Feature flag to enable FTS5-backed search. Set ENABLE_SEARCH=1 (or true) to enable.
SEARCH_ENABLED = str(os.environ.get("ENABLE_SEARCH", "0")).lower() in ("1", "true", "yes")
searcher = None

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Try to initialize search indexer (optional). This uses `backend/search_index.py` and
# will silently fall back to the simple file-scan search if FTS5 isn't available.
if SEARCH_ENABLED:
    try:
        try:
            # When running as a package/module
            from .search_index import create_index_for_docs_root
        except Exception:
            # When running directly from the backend folder
            from search_index import create_index_for_docs_root

        try:
            searcher = create_index_for_docs_root(DOCS_DIR)
            if searcher and searcher.available:
                # Build the initial index in background
                t = threading.Thread(target=lambda: searcher.build_index(DOCS_DIR), daemon=True)
                t.start()
            else:
                print("Search indexer not available; falling back to file-scan search.")
        except Exception as e:
            print("Failed to start search indexer:", e)
            searcher = None
    except Exception as e:
        print("Could not import search_index module:", e)
        searcher = None

class FileContent(BaseModel):
    path: str
    content: str

def get_directory_structure(rootdir):
    """
    Creates a nested dictionary that represents the folder structure of rootdir
    Only includes .md files and folders that contain .md files (recursively)
    """
    structure = []
    try:
        entries = sorted(os.scandir(rootdir), key=lambda e: (not e.is_dir(), e.name.lower()))
        for entry in entries:
            if entry.name.startswith(".") or entry.name in ["venv", "__pycache__", "node_modules", "dist", "build", ".git"]:
                continue
            
            if entry.is_dir():
                # Recursively get children
                children = get_directory_structure(entry.path)
                # Only include folder if it has markdown files (directly or in subfolders)
                if children:
                    item = {
                        "name": entry.name,
                        "path": entry.path,
                        "type": "directory",
                        "children": children
                    }
                    structure.append(item)
            elif entry.name.lower().endswith('.md'):
                # Only include markdown files
                item = {
                    "name": entry.name,
                    "path": entry.path,
                    "type": "file"
                }
                structure.append(item)
    except PermissionError:
        pass
    return structure

def search_markdown_files(root_dir: str, query: str) -> List[dict]:
    """
    Search for query in all markdown files within root_dir.
    Returns a list of matches with file path, name, line number, and snippet.
    """
    results = []
    q = query.lower()
    
    # Using os.walk for efficiency
    for root, dirs, files in os.walk(root_dir):
        # Skip common directories to ignore
        dirs[:] = [d for d in dirs if not (d.startswith('.') or d in ["venv", "__pycache__", "node_modules", "dist", ".git"])]
        
        for file in files:
            if file.lower().endswith('.md'):
                file_path = os.path.join(root, file)
                try:
                    with open(file_path, 'r', encoding='utf-8') as f:
                        for i, line in enumerate(f):
                            if q in line.lower():
                                results.append({
                                    "path": os.path.abspath(file_path),
                                    "name": file,
                                    "line": i + 1,
                                    "snippet": line.strip()
                                })
                                # Return only the first match per file for efficiency
                                break
                    if len(results) >= 50:
                        return results
                except Exception as e:
                    print(f"Error searching file {file_path}: {e}")
    return results


def resolve_path(path: Optional[str]) -> str:
    """
    Resolve a path provided by the frontend or API consumer.
    - If `path` is absolute -> return it as an absolute path.
    - If `path` is relative -> treat it as relative to `DOCS_DIR`.
    - If `path` is None or empty -> return `DOCS_DIR`.
    """
    # Resolve canonical docs root each call in case env changes at runtime
    docs_root = DOCS_DIR_CANONICAL

    if not path:
        return os.path.realpath(DOCS_DIR)

    # Compute candidate absolute path
    if os.path.isabs(path):
        candidate = os.path.realpath(path)
    else:
        candidate = os.path.realpath(os.path.join(DOCS_DIR, path))

    # Normalize for comparison (case-insensitive where applicable)
    candidate_norm = os.path.normcase(os.path.normpath(candidate))

    # Ensure candidate is within docs_root
    try:
        common = os.path.commonpath([docs_root, candidate_norm])
    except ValueError:
        # Raised on Windows if paths are on different drives
        raise HTTPException(status_code=403, detail="Access outside docs root is forbidden")

    if common != docs_root:
        raise HTTPException(status_code=403, detail="Access outside docs root is forbidden")

    return candidate

@app.get("/api/tree")
def get_tree(path: Optional[str] = None):
    """Return directory structure rooted at `path` or the configured docs root."""
    root = resolve_path(path) if path else DOCS_DIR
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
            return {"content": f.read()}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/file")
def save_file(file: FileContent):
    try:
        file_path = resolve_path(file.path)
        # Ensure parent dir exists when saving relative paths
        os.makedirs(os.path.dirname(file_path), exist_ok=True)
        with open(file_path, "w", encoding="utf-8") as f:
            f.write(file.content)
        # Update indexer if enabled
        try:
            if SEARCH_ENABLED and searcher and getattr(searcher, "available", False):
                try:
                    searcher.update_file(file_path, os.path.basename(file_path), file.content)
                except Exception:
                    # Non-fatal: index update failure shouldn't block save
                    pass
        except Exception:
            pass
        return {"status": "success"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/search")
async def search(q: str):
    """
    Search for markdown files containing the query string.
    """
    if not q or len(q.strip()) < 2:
        return []
    # If the optional FTS5-based indexer is enabled, prefer it
    if SEARCH_ENABLED and searcher and getattr(searcher, "available", False):
        try:
            results = searcher.search(q)
            if results:
                return results
        except Exception as e:
            print("Indexed search failed, falling back to file-scan:", e)

    # Fallback: Use configured docs root as the search root (fallback to CWD only if missing)
    search_root = DOCS_DIR if os.path.exists(DOCS_DIR) else os.path.abspath(".")
    return search_markdown_files(search_root, q)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
