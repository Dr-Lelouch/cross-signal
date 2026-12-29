# CrossSignal AI

**Explainable cross-channel scam intelligence and digital forensics.**

CrossSignal helps investigators ingest scam-related reports from email, SMS, and call transcripts; extract forensic indicators; identify potentially related incidents; and preserve evidence for human review.

> Relationship scores are investigation aids, not proof that reports share an attacker. Analysts review and record decisions.

## Project structure

- `backend/` — FastAPI service, persistence, report processing, entity extraction, classification, correlation, graph data, evidence handling, and exports.
- `frontend/` — CrossSignal Noir interface built with React, TypeScript, and Vite.
- `SmishViz-Project/` — dataset and research material, where included.

## Technology

| Area | Main technologies |
|---|---|
| Backend | Python, FastAPI, SQLAlchemy, SQLite, Pydantic |
| Analysis | Pandas, scikit-learn, TF-IDF, NetworkX, NLP utilities |
| Frontend | React, TypeScript, Vite, D3 Force, Lucide |
| Testing | Pytest (backend), Node test runner (frontend) |

## Requirements

- Python version supported by the backend dependencies.
- Node.js and npm (for frontend development/build).
- Git.

## Setup

Run these commands from the repository root in PowerShell.

### 1. Backend

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r backend/requirements.txt
```

Configure environment variables using the example file:

```powershell
Copy-Item backend/.env.example backend/.env
```

Review `backend/.env` and set appropriate local secrets and options. Never commit real `.env` files, API keys, or credentials.

Start the API:

```powershell
python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000
```

API health and interactive documentation (when enabled):

- `http://127.0.0.1:8000/api/health`
- `http://127.0.0.1:8000/docs`

### 2. Frontend

Open a second PowerShell terminal:

```powershell
Set-Location frontend
npm ci
npm run dev
```

Vite prints the local development URL (typically `http://localhost:5173`). Keep the backend running separately when using API-connected features.

For a production build:

```powershell
npm run build
```

The build output is written to `frontend/dist/`. It is generated locally and is not committed to Git.

### 3. Launch the built frontend

The Windows launcher serves the generated production build. On a fresh clone, build it first:

```powershell
Set-Location frontend
npm ci
npm run build
```

Then run `Start-CrossSignal.cmd` from the `frontend` folder. Keep its terminal open while using the app. The launcher uses Node.js and serves the local build; API requests are proxied to the backend on `127.0.0.1:8000`.

The standalone `CrossSignal-Noir.html` file is a preview/demo and uses sample data; it is not a replacement for the API-connected application.

## Environment files

- `backend/.env.example` — backend configuration template.
- `frontend/.env.example` — frontend API base URL template.

Copy templates to local `.env` files only when needed. Keep credentials and secrets out of commits.

## Tests

Backend:

```powershell
python -m pytest
```

Frontend (from `frontend/`):

```powershell
npm test
npm run build
```

## Analysis notes

- Classification and cross-report correlation are separate analysis tasks.
- Shared public indicators (for example, common URL shorteners or public contact details) should not independently establish a campaign.
- Similarity and correlation scores are heuristic prioritisation signals, not calibrated probabilities or legal conclusions.
- Evidence integrity checks and hashes support traceability but do not, by themselves, establish a legally certified chain of custody.

## Security

Use synthetic or appropriately authorized data during development. Configure strong local secrets, restrict allowed origins, protect uploaded evidence and generated exports, and never publish credentials or private investigation data.

## Repository

Personal development repository: [Dr-Lelouch/cross-signal](https://github.com/Dr-Lelouch/cross-signal)
