# CrossSignal Noir — Frontend

The CrossSignal Noir frontend is the investigator-facing interface for the CrossSignal AI backend. It is built with React, TypeScript, Vite, D3 Force, and Lucide.

## Requirements

- Node.js (current LTS recommended)
- npm
- The CrossSignal FastAPI backend for authenticated and API-backed workflows

## First-time setup

From the repository root, open PowerShell and run:

```powershell
Set-Location frontend
npm ci
npm run build
```

The build step is required before using the Windows production launcher. The generated `dist/` directory is intentionally ignored by Git and is not included in a fresh clone.

## Run the frontend

### Development mode

```powershell
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`). Keep the backend running separately for API-backed features.

### Built local app (Windows)

After completing the first-time setup:

- Double-click `Start-CrossSignal.cmd`, or
- Run `node launch.mjs` from this folder.

The launcher serves `dist/` on loopback (usually `http://127.0.0.1:5174`) and proxies `/api/` requests to the backend at `http://127.0.0.1:8000`. If the default port is occupied, it selects another available local port. Keep the terminal open while using the app; press Ctrl+C to stop it.

If the launcher reports that the build is missing, run:

```powershell
npm ci
npm run build
```

## Backend connection

Start the backend from the repository root in another terminal:

```powershell
python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000
```

Check the API at `http://127.0.0.1:8000/api/health`. The frontend's local launcher forwards API requests to this backend. Backend authentication, permissions, storage, and model configuration remain controlled by the backend.

For the isolated demo workflow (if supported by the checked-out backend version), consult the backend's demo instructions and use only synthetic or authorized public data.

## Standalone preview

Open `CrossSignal-Noir.html` directly in a browser to view the static standalone preview. It uses sample data and does not provide the full authenticated backend workflow.

## Configuration

See the repository's `frontend/.env.example`. For Vite, variables exposed to browser code must use the `VITE_` prefix. Do not put secrets in frontend environment variables.

## Scripts

| Command | Purpose |
|---|---|
| `npm ci` | Install exact dependencies from the lockfile |
| `npm run dev` | Start Vite development server |
| `npm run build` | Type-check and create the production build in `dist/` |
| `npm run preview` | Preview the Vite production build |
| `npm test` | Run frontend checks |

After changing frontend source, run `npm test` and `npm run build` before committing.
