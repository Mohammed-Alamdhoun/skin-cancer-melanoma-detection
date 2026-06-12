#!/usr/bin/env bash
# Launch the backend (FastAPI) and frontend (Vite) together.
# Stop both with Ctrl-C.
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_PORT=8000
FRONTEND_PORT=5173

cleanup() {
  echo ""
  echo "Shutting down…"
  [[ -n "${BACK_PID:-}" ]] && kill "$BACK_PID" 2>/dev/null || true
  [[ -n "${FRONT_PID:-}" ]] && kill "$FRONT_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

echo "Starting backend on :$BACKEND_PORT …"
( cd "$HERE/backend" && python3 -m uvicorn main:app --host 127.0.0.1 --port "$BACKEND_PORT" ) &
BACK_PID=$!

echo "Starting frontend on :$FRONTEND_PORT …"
( cd "$HERE/frontend" && npm run dev ) &
FRONT_PID=$!

echo ""
echo "  Backend : http://127.0.0.1:$BACKEND_PORT/api/health"
echo "  Frontend: http://localhost:$FRONTEND_PORT"
echo ""
echo "Press Ctrl-C to stop both."

wait
