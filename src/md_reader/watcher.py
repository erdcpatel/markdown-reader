import os
import threading
import time
from typing import Callable, Dict, Optional

try:
    from watchdog.events import FileSystemEventHandler
    from watchdog.observers import Observer

    WATCHDOG_AVAILABLE = True
except Exception:
    FileSystemEventHandler = object  # type: ignore
    Observer = None  # type: ignore
    WATCHDOG_AVAILABLE = False

_IGNORE_DIRS = {"venv", ".venv", "__pycache__", "node_modules", "dist", "build", ".git", ".search_index"}


def _should_ignore(path: str, root: str) -> bool:
    try:
        rel = os.path.relpath(path, root)
    except ValueError:
        return True
    parts = rel.split(os.sep)
    return any(p.startswith(".") or p in _IGNORE_DIRS for p in parts[:-1])


def _is_markdown(path: str) -> bool:
    return bool(path) and path.lower().endswith(".md")


class _MarkdownEventHandler(FileSystemEventHandler):
    """Debounced watchdog handler that syncs .md changes into SearchIndex."""

    def __init__(
        self,
        root: str,
        searcher,
        debounce_seconds: float = 0.25,
        on_event: Optional[Callable[[str, str], None]] = None,
    ):
        super().__init__()
        self.root = os.path.abspath(root)
        self.searcher = searcher
        self.debounce_seconds = debounce_seconds
        self.on_event = on_event
        self._lock = threading.Lock()
        self._pending: Dict[str, threading.Timer] = {}

    def _schedule(self, path: str, action: str) -> None:
        if not _is_markdown(path) or _should_ignore(path, self.root):
            return
        abs_path = os.path.abspath(path)
        with self._lock:
            existing = self._pending.pop(abs_path, None)
            if existing:
                existing.cancel()
            timer = threading.Timer(self.debounce_seconds, self._apply, args=(abs_path, action))
            timer.daemon = True
            self._pending[abs_path] = timer
            timer.start()

    def _apply(self, abs_path: str, action: str) -> None:
        with self._lock:
            self._pending.pop(abs_path, None)

        if action == "remove" or not os.path.exists(abs_path):
            if self.searcher and getattr(self.searcher, "available", False):
                self.searcher.remove_file(abs_path)
            if self.on_event:
                self.on_event("file_deleted", abs_path)
            return

        try:
            with open(abs_path, "r", encoding="utf-8") as fh:
                content = fh.read()
            if self.searcher and getattr(self.searcher, "available", False):
                self.searcher.update_file(abs_path, os.path.basename(abs_path), content)
            if self.on_event:
                self.on_event("file_changed", abs_path)
        except Exception as e:
            print(f"MarkdownWatcher: failed to index {abs_path}: {e}")

    def on_created(self, event):
        if not event.is_directory:
            self._schedule(event.src_path, "upsert")

    def on_modified(self, event):
        if not event.is_directory:
            self._schedule(event.src_path, "upsert")

    def on_deleted(self, event):
        if not event.is_directory:
            self._schedule(event.src_path, "remove")

    def on_moved(self, event):
        if not event.is_directory:
            self._schedule(event.src_path, "remove")
            self._schedule(event.dest_path, "upsert")

    def cancel_all(self) -> None:
        with self._lock:
            for timer in self._pending.values():
                timer.cancel()
            self._pending.clear()


class MarkdownWatcher:
    """Background filesystem watcher that keeps the FTS5 index in sync."""

    def __init__(
        self,
        root: str,
        searcher,
        debounce_seconds: float = 0.25,
        on_event: Optional[Callable[[str, str], None]] = None,
    ):
        self.root = os.path.abspath(root)
        self.searcher = searcher
        self.debounce_seconds = debounce_seconds
        self.on_event = on_event
        self._observer: Optional[object] = None
        self._handler: Optional[_MarkdownEventHandler] = None
        self.active = False

    def start(self) -> bool:
        if not WATCHDOG_AVAILABLE or not os.path.isdir(self.root):
            return False
        if self.active:
            return True
        try:
            self._handler = _MarkdownEventHandler(
                self.root, self.searcher, self.debounce_seconds, self.on_event
            )
            self._observer = Observer()
            self._observer.schedule(self._handler, self.root, recursive=True)
            self._observer.start()
            self.active = True
            return True
        except Exception as e:
            print("MarkdownWatcher failed to start:", e)
            self.active = False
            return False

    def stop(self) -> None:
        if self._handler:
            self._handler.cancel_all()
        if self._observer and self.active:
            try:
                self._observer.stop()
                self._observer.join(timeout=2.0)
            except Exception:
                pass
        self.active = False
