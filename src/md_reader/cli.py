"""CLI entry point for the `md-reader` PyPI package."""

from __future__ import annotations

import argparse
import os
import threading
import time
import urllib.request
import webbrowser

import uvicorn

from md_reader import __version__

DEFAULT_HOST = "127.0.0.1"
DEFAULT_PORT = 8765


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
        prog="md-reader",
        description="Local-first Markdown documentation viewer & editor with FTS5 search, Mermaid, and live sync.",
    )
    parser.add_argument("--version", action="version", version=f"%(prog)s {__version__}")
    parser.add_argument("--docs", help="Path to the initial markdown documentation folder (default: current directory).")
    parser.add_argument("--host", default=DEFAULT_HOST, help=f"Host to bind (default: {DEFAULT_HOST}).")
    parser.add_argument("--port", type=int, default=DEFAULT_PORT, help=f"Port to bind (default: {DEFAULT_PORT}).")
    parser.add_argument("--no-browser", action="store_true", help="Do not automatically open the browser.")
    parser.add_argument("--no-search", action="store_true", help="Disable SQLite FTS5 indexing and use live file-scan.")
    args = parser.parse_args()

    # Default to the user's current working directory when launched via `md-reader`
    docs_root = os.path.abspath(os.path.expanduser(args.docs)) if args.docs else os.getcwd()
    os.environ["MARKDOWN_ROOT"] = docs_root
    if args.no_search:
        os.environ["ENABLE_SEARCH"] = "0"

    # Configure CORS for the bound origin as well as localhost aliases
    extra_origins = [
        f"http://{args.host}:{args.port}",
        f"http://localhost:{args.port}",
        f"http://127.0.0.1:{args.port}",
    ]
    existing = os.environ.get("CORS_ORIGINS", "")
    merged = list(dict.fromkeys([o.strip() for o in existing.split(",") if o.strip()] + extra_origins))
    os.environ["CORS_ORIGINS"] = ",".join(merged)

    url = f"http://{args.host}:{args.port}"
    print(f"Markdown Reader v{__version__}")
    print(f"  Docs: {docs_root}")
    print(f"  URL:  {url}")
    print("Press Ctrl+C to stop.")

    if not args.no_browser:
        threading.Thread(target=_wait_and_open_browser, args=(url,), daemon=True).start()

    from md_reader.main import app

    uvicorn.run(app, host=args.host, port=args.port)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
