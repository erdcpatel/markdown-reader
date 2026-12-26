"""CLI entry point for the `markdesk` PyPI package."""

from __future__ import annotations

import argparse
import os
import shutil
import tempfile
import threading
import time
import urllib.request
import webbrowser
from pathlib import Path

import uvicorn

from markdesk import __version__

DEFAULT_HOST = "127.0.0.1"
DEFAULT_PORT = 8765


def _prepare_demo_workspace() -> str:
    """Copy bundled demo markdown docs into a safe temporary directory."""
    source_dir = Path(__file__).resolve().parent / "demo_docs"
    if not source_dir.is_dir():
        raise FileNotFoundError(f"Bundled demo docs not found at {source_dir}")
    demo_root = tempfile.mkdtemp(prefix="markdesk-demo-")
    shutil.copytree(source_dir, demo_root, dirs_exist_ok=True)
    return demo_root


def _wait_and_open_browser(url: str, timeout: float = 15.0) -> None:
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=1.0):
                webbrowser.open(url)
                return
        except Exception:
            time.sleep(0.25)


def main() -> int:
    parser = argparse.ArgumentParser(
        prog="markdesk",
        description="Local-first Markdown documentation viewer & editor with FTS5 search, Mermaid, and live sync.",
    )
    parser.add_argument("--version", action="version", version=f"%(prog)s {__version__}")
    parser.add_argument("--docs", help="Path to the initial markdown documentation folder (default: current directory).")
    parser.add_argument("--demo", action="store_true", help="Launch a temporary showcase workspace demonstrating all features.")
    parser.add_argument("--host", default=DEFAULT_HOST, help=f"Host to bind (default: {DEFAULT_HOST}).")
    parser.add_argument("--port", type=int, default=DEFAULT_PORT, help=f"Port to bind (default: {DEFAULT_PORT}).")
    parser.add_argument("--no-browser", action="store_true", help="Do not automatically open the browser.")
    parser.add_argument("--no-search", action="store_true", help="Disable SQLite FTS5 indexing and use live file-scan.")
    args = parser.parse_args()

    demo_dir: str | None = None
    if args.demo:
        demo_dir = _prepare_demo_workspace()
        docs_root = demo_dir
    else:
        docs_root = os.path.abspath(os.path.expanduser(args.docs)) if args.docs else os.getcwd()

    os.environ["MARKDOWN_ROOT"] = docs_root
    if args.no_search:
        os.environ["ENABLE_SEARCH"] = "0"

    extra_origins = [
        f"http://{args.host}:{args.port}",
        f"http://localhost:{args.port}",
        f"http://127.0.0.1:{args.port}",
    ]
    existing = os.environ.get("CORS_ORIGINS", "")
    merged = list(dict.fromkeys([o.strip() for o in existing.split(",") if o.strip()] + extra_origins))
    os.environ["CORS_ORIGINS"] = ",".join(merged)

    url = f"http://{args.host}:{args.port}"
    print(f"MarkDesk v{__version__}{' (demo mode)' if args.demo else ''}")
    print(f"  Docs: {docs_root}")
    if args.demo:
        print("  Note: Demo sandbox is temporary and cleaned up on exit.")
    print(f"  URL:  {url}")
    print("Press Ctrl+C to stop.")

    if not args.no_browser:
        threading.Thread(target=_wait_and_open_browser, args=(url,), daemon=True).start()

    try:
        from markdesk.main import app

        uvicorn.run(app, host=args.host, port=args.port)
        return 0
    finally:
        if demo_dir and os.path.isdir(demo_dir):
            shutil.rmtree(demo_dir, ignore_errors=True)


if __name__ == "__main__":
    raise SystemExit(main())
