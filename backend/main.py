from fastapi import FastAPI, HTTPException, Body
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import os
import glob
from typing import List, Optional

app = FastAPI()

DOCS_DIR = os.path.abspath("docs")
if not os.path.exists(DOCS_DIR):
    os.makedirs(DOCS_DIR)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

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

@app.get("/api/tree")
def get_tree(path: str = "."):
    # Security: Ensure path is within allowed bounds? 
    # For local app, assuming user has access.
    root = os.path.abspath(path)
    return get_directory_structure(root)

@app.get("/api/file")
def read_file(path: str):
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="File not found")
    try:
        with open(path, "r", encoding="utf-8") as f:
            return {"content": f.read()}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/file")
def save_file(file: FileContent):
    try:
        with open(file.path, "w", encoding="utf-8") as f:
            f.write(file.content)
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
    
    # If DOCS_DIR exists, search there. Otherwise search from current dir.
    # But for this app, we specifically focus on the docs folder if it exists.
    search_root = DOCS_DIR if os.path.exists(DOCS_DIR) else os.path.abspath(".")
    return search_markdown_files(search_root, q)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
