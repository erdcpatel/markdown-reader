import os
import re
import sqlite3
import threading
import time
from typing import Dict, List, Optional, Tuple


_TOKEN_RE = re.compile(r"[A-Za-z0-9_]+")
_HEADING_RE = re.compile(r"^\s{0,3}#{1,6}\s+(.+?)\s*$")
_IGNORE_DIRS = {"venv", ".venv", "__pycache__", "node_modules", "dist", "build", ".git"}


def _build_fts_query(raw_query: str) -> Tuple[str, List[str]]:
    """Convert raw user text into a safe, prefix-matching FTS5 query and highlight terms."""
    terms = [t for t in _TOKEN_RE.findall(raw_query.lower()) if t]
    if not terms:
        return "", []
    # Deduplicate preserving order
    unique_terms: List[str] = list(dict.fromkeys(terms))
    # Quote each token safely and add trailing wildcard for responsive prefix matching
    fts_query = " AND ".join(f'"{t}"*' for t in unique_terms)
    return fts_query, unique_terms


def _find_match_metadata(content: str, terms: List[str]) -> Tuple[int, Optional[str], str]:
    """Return (line_number, nearest_heading, clean_snippet) for the best matching line."""
    lines = content.splitlines()
    if not lines:
        return 1, None, ""

    best_idx = 0
    best_hits = -1
    current_heading: Optional[str] = None
    best_heading: Optional[str] = None

    for i, line in enumerate(lines):
        h_match = _HEADING_RE.match(line)
        if h_match:
            current_heading = h_match.group(1).strip()

        lower = line.lower()
        hits = sum(1 for t in terms if t in lower)
        if hits > best_hits:
            best_hits = hits
            best_idx = i
            best_heading = current_heading
            if hits == len(terms):
                # Prefer the first line matching all terms
                break

    raw_snippet = lines[best_idx].strip()
    if not raw_snippet and best_idx + 1 < len(lines):
        raw_snippet = lines[best_idx + 1].strip()
    # Keep snippet readable and bounded
    if len(raw_snippet) > 180:
        raw_snippet = raw_snippet[:177].rstrip() + "..."
    return best_idx + 1, best_heading, raw_snippet


class SearchIndex:
    """SQLite FTS5-backed full-text search index for markdown files.

    - Stores DB at `<docs_root>/.search_index/search.db`.
    - Provides `build_index(root)`, `search(q)`, `update_file(path, name, content)`,
      `remove_file(path)`, and `stats()`.
    - Uses BM25 ranking and returns plain-text snippets + line numbers + headings
      so the frontend can safely highlight matches without injecting raw HTML.
    - If FTS5 is not available, `available` is False and methods become safe no-ops.
    """

    def __init__(self, db_path: str):
        self.db_path = db_path
        self._lock = threading.Lock()
        self.available = False
        self.indexed_files = 0
        self.last_indexed_at: Optional[float] = None
        try:
            os.makedirs(os.path.dirname(self.db_path), exist_ok=True)
            conn = sqlite3.connect(self.db_path)
            cur = conn.cursor()
            cur.execute(
                "CREATE VIRTUAL TABLE IF NOT EXISTS docs USING fts5(path UNINDEXED, name, content, tokenize='porter unicode61');"
            )
            conn.commit()
            conn.close()
            self.available = True
        except Exception as e:
            print("SearchIndex init error (FTS5 may be missing):", e)
            self.available = False

    def _connect(self):
        return sqlite3.connect(self.db_path, check_same_thread=False)

    def stats(self) -> Dict:
        return {
            "available": self.available,
            "indexed_files": self.indexed_files,
            "last_indexed_at": self.last_indexed_at,
        }

    def build_index(self, root: str) -> bool:
        """Rebuild the entire index from `root`. Returns True on success."""
        if not self.available:
            return False
        with self._lock:
            conn = self._connect()
            cur = conn.cursor()
            count = 0
            try:
                cur.execute("DELETE FROM docs;")
                for r, dirs, files in os.walk(root):
                    dirs[:] = [
                        d for d in dirs if not (d.startswith(".") or d in _IGNORE_DIRS)
                    ]
                    for fn in files:
                        if not fn.lower().endswith(".md"):
                            continue
                        path = os.path.join(r, fn)
                        try:
                            with open(path, "r", encoding="utf-8") as fh:
                                content = fh.read()
                            cur.execute(
                                "INSERT INTO docs (path, name, content) VALUES (?, ?, ?)",
                                (os.path.abspath(path), fn, content),
                            )
                            count += 1
                        except Exception as e:
                            print("SearchIndex: failed to index", path, e)

                conn.commit()
                self.indexed_files = count
                self.last_indexed_at = time.time()
                return True
            except Exception as e:
                print("SearchIndex build error:", e)
                return False
            finally:
                conn.close()

    def search(self, q: str, limit: int = 50, root_prefix: Optional[str] = None) -> List[Dict]:
        """Perform a BM25-ranked FTS5 search with safe plain-text snippets and line numbers."""
        if not self.available or not q or len(q.strip()) < 1:
            return []

        fts_query, terms = _build_fts_query(q)
        if not fts_query:
            return []

        normalized_prefix = (
            os.path.normcase(os.path.realpath(root_prefix)) if root_prefix else None
        )

        with self._lock:
            conn = self._connect()
            cur = conn.cursor()
            try:
                stmt = """
                    SELECT path, name, content, bm25(docs, 0.0, 4.0, 1.0) AS rank
                    FROM docs
                    WHERE docs MATCH ?
                    ORDER BY rank
                    LIMIT ?
                """
                # Fetch a few extra if filtering by root_prefix
                fetch_limit = limit * 3 if normalized_prefix else limit
                cur.execute(stmt, (fts_query, fetch_limit))
                rows = cur.fetchall()
                results: List[Dict] = []
                for p, name, content, rank in rows:
                    if normalized_prefix:
                        p_norm = os.path.normcase(os.path.realpath(p))
                        try:
                            if os.path.commonpath([normalized_prefix, p_norm]) != normalized_prefix:
                                continue
                        except ValueError:
                            continue

                    line_no, heading, snippet = _find_match_metadata(content or "", terms)
                    results.append(
                        {
                            "path": p,
                            "name": name,
                            "line": line_no,
                            "heading": heading,
                            "snippet": snippet,
                            "highlights": terms,
                            "score": round(float(-rank), 4) if rank is not None else 0.0,
                            "source": "fts5",
                        }
                    )
                    if len(results) >= limit:
                        break
                return results
            except Exception as e:
                print("SearchIndex search error (falling back):", e)
                return []
            finally:
                conn.close()

    def update_file(self, path: str, name: str, content: str) -> bool:
        """Upsert a single file into the index."""
        if not self.available:
            return False
        abs_path = os.path.abspath(path)
        with self._lock:
            conn = self._connect()
            cur = conn.cursor()
            try:
                cur.execute("DELETE FROM docs WHERE path = ?", (abs_path,))
                cur.execute(
                    "INSERT INTO docs (path, name, content) VALUES (?, ?, ?)",
                    (abs_path, name, content),
                )
                conn.commit()
                cur.execute("SELECT COUNT(*) FROM docs")
                self.indexed_files = cur.fetchone()[0]
                self.last_indexed_at = time.time()
                return True
            except Exception as e:
                print("SearchIndex update_file error:", e)
                return False
            finally:
                conn.close()

    def remove_file(self, path: str) -> bool:
        if not self.available:
            return False
        abs_path = os.path.abspath(path)
        with self._lock:
            conn = self._connect()
            cur = conn.cursor()
            try:
                cur.execute("DELETE FROM docs WHERE path = ?", (abs_path,))
                conn.commit()
                cur.execute("SELECT COUNT(*) FROM docs")
                self.indexed_files = cur.fetchone()[0]
                self.last_indexed_at = time.time()
                return True
            except Exception as e:
                print("SearchIndex remove_file error:", e)
                return False
            finally:
                conn.close()


def create_index_for_docs_root(docs_root: str) -> SearchIndex:
    db_dir = os.path.join(docs_root, ".search_index")
    db_path = os.path.join(db_dir, "search.db")
    return SearchIndex(db_path)
