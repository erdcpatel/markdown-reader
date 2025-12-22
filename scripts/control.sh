#!/usr/bin/env bash
# Control script to start/stop/status backend and frontend (macOS / Linux)
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PIDS_DIR="$ROOT_DIR/.pids"
LOGS_DIR="$ROOT_DIR/logs"
mkdir -p "$PIDS_DIR" "$LOGS_DIR"

backend_pidfile="$PIDS_DIR/backend.pid"
frontend_pidfile="$PIDS_DIR/frontend.pid"

start_backend() {
  if [ -f "$backend_pidfile" ] && kill -0 "$(cat "$backend_pidfile")" 2>/dev/null; then
    echo "Backend already running (pid $(cat "$backend_pidfile"))."
    return 0
  fi

  echo "Starting backend..."
  # Prefer virtualenv uvicorn if present
  if [ -x "$ROOT_DIR/backend/.venv/bin/uvicorn" ]; then
    UVICORN="$ROOT_DIR/backend/.venv/bin/uvicorn"
  else
    UVICORN="uvicorn"
  fi

  (cd "$ROOT_DIR/backend" && nohup env MARKDOWN_ROOT="${MARKDOWN_ROOT:-$ROOT_DIR}" $UVICORN main:app --host 127.0.0.1 --port 8000 > "$LOGS_DIR/backend.log" 2>&1 & echo $! > "$backend_pidfile")
  sleep 0.5
  # Try to detect the actual uvicorn process (uvicorn may spawn children). Prefer the uvicorn main:app process.
  uv_pid=$(pgrep -f "uvicorn.*main:app" | head -n 1 || true)
  if [ -n "$uv_pid" ]; then
    echo "$uv_pid" > "$backend_pidfile"
  fi
  echo "Backend started (pid $(cat "$backend_pidfile")). Log: $LOGS_DIR/backend.log"
}

stop_backend() {
  if [ ! -f "$backend_pidfile" ]; then
    echo "Backend pidfile not found. Is it running?"
    return 1
  fi
  pid=$(cat "$backend_pidfile")
  # If the recorded PID isn't running, try to locate uvicorn process
  if ! kill -0 "$pid" 2>/dev/null; then
    alt=$(pgrep -f "uvicorn.*main:app" | head -n 1 || true)
    if [ -n "$alt" ]; then
      pid=$alt
    fi
  fi
  echo "Stopping backend pid $pid..."
  kill "$pid" || true
  rm -f "$backend_pidfile"
  echo "Stopped."
}

status_backend() {
  if [ -f "$backend_pidfile" ]; then
    pid=$(cat "$backend_pidfile")
    if kill -0 "$pid" 2>/dev/null; then
      echo "Backend running (pid $pid)."
      return 0
    fi
  fi
  # Fallback: detect any uvicorn main:app process
  uv_pid=$(pgrep -f "uvicorn.*main:app" | head -n 1 || true)
  if [ -n "$uv_pid" ]; then
    echo "Backend running (pid $uv_pid)."
  else
    echo "Backend not running."
  fi
}

start_frontend() {
  if [ -f "$frontend_pidfile" ] && kill -0 "$(cat "$frontend_pidfile")" 2>/dev/null; then
    echo "Frontend already running (pid $(cat "$frontend_pidfile"))."
    return 0
  fi

  echo "Starting frontend (Vite)..."
  (cd "$ROOT_DIR/frontend" && nohup npm run dev > "$LOGS_DIR/frontend.log" 2>&1 & echo $! > "$frontend_pidfile")
  sleep 0.5
  echo "Frontend started (pid $(cat "$frontend_pidfile")). Log: $LOGS_DIR/frontend.log"
}

stop_frontend() {
  if [ ! -f "$frontend_pidfile" ]; then
    echo "Frontend pidfile not found. Is it running?"
    return 1
  fi
  pid=$(cat "$frontend_pidfile")
  echo "Stopping frontend pid $pid..."
  kill "$pid" || true
  rm -f "$frontend_pidfile"
  echo "Stopped."
}

status_frontend() {
  if [ -f "$frontend_pidfile" ] && kill -0 "$(cat "$frontend_pidfile")" 2>/dev/null; then
    echo "Frontend running (pid $(cat "$frontend_pidfile"))."
  else
    echo "Frontend not running."
  fi
}

usage() {
  cat <<EOF
Usage: $0 <command>

Commands:
  start:backend     Start the backend server
  stop:backend      Stop the backend server
  status:backend    Show backend status
  start:frontend    Start the frontend dev server
  stop:frontend     Stop the frontend dev server
  status:frontend   Show frontend status
  help              Show this help

Environment:
  MARKDOWN_ROOT - optional path passed to backend (defaults to project root)

Logs are written to $LOGS_DIR and pidfiles to $PIDS_DIR
EOF
}

case "${1:-}" in
  start:backend) start_backend ;;
  stop:backend) stop_backend ;;
  status:backend) status_backend ;;
  start:frontend) start_frontend ;;
  stop:frontend) stop_frontend ;;
  status:frontend) status_frontend ;;
  help|"" ) usage ;;
  *) echo "Unknown command: $1"; usage; exit 2 ;;
esac
