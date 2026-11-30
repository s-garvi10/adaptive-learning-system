# EduAdapt AI — Modular 4-Team Architecture

Organized into 4 independent, modular team folders:

```text
eduadapt-ai-modular/
├── frontend/          # Team Member 1: React 18 + Vite 5 + Recharts + Accessibility UI
├── backend/           # Team Member 2: Python Flask & FastAPI REST API + Services
├── ml_engine/         # Team Member 3: TensorFlow/NumPy MLP, BKT, IRT, Resource Aggregator & Telemetry
├── database/          # Team Member 4: MongoDB + SQLite Dual-Database Adapter & Seed Data
├── docker-compose.yml # One-command MongoDB + Backend container orchestration
├── start.sh           # macOS / Linux launcher
└── start.bat          # Windows launcher
```

## Quick Start in VS Code

### Terminal 1 — Backend + ML Engine + Database (from project root)
```powershell
pip install -r backend/requirements.txt
python -m backend.flask_app
```
*(Or with FastAPI: `python -m uvicorn backend.main:app --reload --port 8000`)*

### Terminal 2 — Frontend (inside `frontend/`)
```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

Open **`http://localhost:5173`** in your browser.

## Production API URL

The frontend uses the Vite proxy for local development. For a production build,
set `VITE_API_BASE_URL` to the backend API base URL, including `/api` (for
example, `https://your-backend.example.com/api`), before running `npm run build`.
If the frontend and backend share a host with an `/api` reverse proxy, the
variable can be omitted.
