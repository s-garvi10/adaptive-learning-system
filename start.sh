#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

echo "Starting EduAdapt AI Backend (Flask + ML Engine + Database) on http://127.0.0.1:8000 ..."
python3 -m backend.flask_app &
BACKEND_PID=$!
trap "kill $BACKEND_PID 2>/dev/null || true" EXIT

cd frontend
if [ ! -d "node_modules" ]; then
  npm install
fi
npm run dev
