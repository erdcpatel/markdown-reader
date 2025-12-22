import os
import sqlite3
import threading
from typing import List, Dict


class SearchIndex:
    """Simple SQLite FTS5-backed index for markdown files.

    - Creates a DB at `<docs_root>/.search_index/search.db`.
    - Provides `build_index(root)`, `search(q)`, `update_file(path, name, content)`, and `remove_file(path)`.
    - If FTS5 is not available, `available` is False and methods become no-ops/fallbacks.
    """

    def __init__(self, db_path: str):
        self.db_path = db_path
        self._lock = threading.Lock()
        self.available = False
        try:
            os.makedirs(os.path.dirname(self.db_path), exist_ok=True)
            # Connect and try to create FTS5 virtual table
            conn = sqlite3.connect(self.db_path)
            cur = conn.cursor()
            # Create a virtual FTS5 table named 'docs' with columns (path, name, content)
            cur.execute("CREATE VIRTUAL TABLE IF NOT EXISTS docs USING fts5(path, name, content);")
            conn.commit()
            conn.close()
            self.available = True
        except Exception as e:
            # FTS5 may not be available in the runtime. Fail gracefully.
            print("SearchIndex init error (FTS5 may be missing):", e)
            self.available = False

    def _connect(self):
        return sqlite3.connect(self.db_path, check_same_thread=False)

    def build_index(self, root: str) -> bool:
        """Rebuild the entire index from `root`. Returns True on success."""
        if not self.available:
            return False
        with self._lock:
            conn = self._connect()
            cur = conn.cursor()
            try:
                # Clear existing entries
                cur.execute("DELETE FROM docs;")

                for r, dirs, files in os.walk(root):
                    # filter common ignore dirs
                    dirs[:] = [d for d in dirs if not (d.startswith('.') or d in ("venv", "__pycache__", "node_modules", "dist", "build", ".git"))]
                    for fn in files:
                        if not fn.lower().endswith('.md'):
                            continue
                        path = os.path.join(r, fn)
                        try:
                            with open(path, 'r', encoding='utf-8') as fh:
                                content = fh.read()
                            cur.execute("INSERT INTO docs (path, name, content) VALUES (?, ?, ?)", (os.path.abspath(path), fn, content))
                        except Exception as e:
                            print("SearchIndex: failed to index", path, e)

                conn.commit()
                return True
            except Exception as e:
                print("SearchIndex build error:", e)
                return False
            finally:
                conn.close()

    def search(self, q: str, limit: int = 50) -> List[Dict]:
        """Perform an FTS5 search. Returns a list of dicts with path, name, snippet."""
        if not self.available or not q or len(q.strip()) < 1:
            return []
        with self._lock:
            conn = self._connect()
            cur = conn.cursor()
            try:
                # Use MATCH for FTS5 and snippet() to grab a highlighted snippet from the content column (index 2)
                stmt = "SELECT path, name, snippet(docs, 2, '<b>', '</b>', '...', 64) as snippet FROM docs WHERE docs MATCH ? LIMIT ?"
                cur.execute(stmt, (q, limit))
                rows = cur.fetchall()
                results = []
                for p, name, snippet in rows:
                    results.append({"path": p, "name": name, "snippet": snippet})
                return results
            except Exception as e:
                print("SearchIndex search error (falling back):", e)
                return []
            finally:
                conn.close()

    def update_file(self, path: str, name: str, content: str):
        """Upsert a single file into the index."""
        if not self.available:
            return False
        with self._lock:
            conn = self._connect()
            cur = conn.cursor()
            try:
                cur.execute("DELETE FROM docs WHERE path = ?", (os.path.abspath(path),))
                cur.execute("INSERT INTO docs (path, name, content) VALUES (?, ?, ?)", (os.path.abspath(path), name, content))
                conn.commit()
                return True
            except Exception as e:
                print("SearchIndex update_file error:", e)
                return False
            finally:
                conn.close()

    def remove_file(self, path: str):
        if not self.available:
            return False
        with self._lock:
            conn = self._connect()
            cur = conn.cursor()
            try:
                cur.execute("DELETE FROM docs WHERE path = ?", (os.path.abspath(path),))
                conn.commit()
                return True
            except Exception as e:
                print("SearchIndex remove_file error:", e)
                return False
            finally:
                conn.close()


def create_index_for_docs_root(docs_root: str):
    db_dir = os.path.join(docs_root, '.search_index')
    db_path = os.path.join(db_dir, 'search.db')
    return SearchIndex(db_path)
