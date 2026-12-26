#!/usr/bin/env python3
"""Cross-platform launcher for Markdown Reader (Windows, macOS, Linux).

Usage:
    python run.py                 # Single-server mode (serves API + prebuilt frontend/dist)
    python run.py --dev           # Dev mode (runs FastAPI --reload + Vite dev server together)
    python run.py --docs ~/notes  # Start directly in a specific markdown folder
    python run.py --no-browser    # Do not open the browser automatically
"""

import argparse
import os
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import urllib.request
import webbrowser
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent
BACKEND_DIR = ROOT_DIR / "backend"
FRONTEND_DIR = ROOT_DIR / "frontend"

DEFAULT_BACKEND_PORT = 8765
DEFAULT_FRONTEND_PORT = 5178


def _wait_and_open_browser(url: str, timeout: float = 15.0) -> None:
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=1.0):
                webbrowser.open(url)
                return
        except Exception:
            time.sleep(0.25)


def _terminate(procs: list[subprocess.Popen]) -> None:
    for proc in procs:
        if proc.poll() is None:
            proc.terminate()
    for proc in procs:
        try:
            proc.wait(timeout=4)
        except subprocess.TimeoutExpired:
            proc.kill()


def main() -> int:
    parser = argparse.ArgumentParser(description="Start Markdown Reader locally.")
    parser.add_argument("--dev", action="store_true", help="Run FastAPI (--reload) and Vite dev server together.")
    parser.add_argument("--host", default="127.0.0.1", help="Backend host (default: 127.0.0.1).")
    parser.add_argument("--port", type=int, default=DEFAULT_BACKEND_PORT, help=f"Backend port (default: {DEFAULT_BACKEND_PORT}).")
    parser.add_argument("--docs", help="Optional initial MARKDOWN_ROOT folder path.")
    parser.add_argument("--demo", action="store_true", help="Launch a temporary showcase workspace demonstrating all features.")
    parser.add_argument("--no-browser", action="store_true", help="Do not automatically open the browser.")
    args = parser.parse_args()

    env = os.environ.copy()
    demo_dir: str | None = None
    if args.demo:
        source_dir = ROOT_DIR / "src" / "markdesk" / "demo_docs"
        demo_dir = tempfile.mkdtemp(prefix="markdesk-demo-")
        shutil.copytree(source_dir, demo_dir, dirs_exist_ok=True)
        env["MARKDOWN_ROOT"] = demo_dir
    elif args.docs:
        env["MARKDOWN_ROOT"] = os.path.abspath(os.path.expanduser(args.docs))

    backend_cmd = [
        sys.executable,
        "-m",
        "uvicorn",
        "main:app",
        "--host",
        args.host,
        "--port",
        str(args.port),
    ]
    if args.dev:
        backend_cmd.append("--reload")

    procs: list[subprocess.Popen] = []
    target_url = f"http://localhost:{DEFAULT_FRONTEND_PORT}" if args.dev else f"http://{args.host}:{args.port}"

    print(f"Starting Markdown Reader ({'dev' if args.dev else 'client'} mode)...")
    print(f"  Backend: {args.host}:{args.port}")
    procs.append(subprocess.Popen(backend_cmd, cwd=BACKEND_DIR, env=env))

    if args.dev:
        npm_bin = shutil.which("npm.cmd" if os.name == "nt" else "npm") or shutil.which("npm")
        if not npm_bin:
            print("Error: npm not found on PATH. Install Node.js or run without --dev.", file=sys.stderr)
            _terminate(procs)
            return 1
        print(f"  Frontend: http://localhost:{DEFAULT_FRONTEND_PORT}")
        procs.append(subprocess.Popen([npm_bin, "run", "dev"], cwd=FRONTEND_DIR, env=env))

    print(f"  URL: {target_url}")
    print("Press Ctrl+C to stop.")

    if not args.no_browser:
        t = threading.Thread(target=_wait_and_open_browser, args=(target_url,), daemon=True)
        t.start()

    try:
        while True:
            for proc in procs:
                code = proc.poll()
                if code is not None:
                    return code
            time.sleep(0.3)
    except KeyboardInterrupt:
        print("\nStopping Markdown Reader...")
        return 0
    finally:
        _terminate(procs)
        if demo_dir and os.path.isdir(demo_dir):
            shutil.rmtree(demo_dir, ignore_errors=True)


if __name__ == "__main__":
    raise SystemExit(main())
