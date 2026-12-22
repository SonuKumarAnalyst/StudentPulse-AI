# Development guide

## Prerequisites

The repository's local Windows/PowerShell setup uses Node.js 24.20.0 and Python 3.14.7. npm is available through `npm.cmd`; requirements are pinned in backend/requirements.txt and the frontend uses package-lock.json. A Gemini Developer API key is required for live Gemini workflows. Other modules and the deterministic demo roadmap work without it.

## Setup

From the repository root, preserve existing config and create a template only when absent.

```powershell
if (-not (Test-Path backend\.env)) { Copy-Item backend\.env.example backend\.env }
py -3.14 -m venv backend\.venv
$env:DISABLE_SQLALCHEMY_CEXT = "1"
backend\.venv\Scripts\python.exe -m pip install --no-binary=SQLAlchemy -r backend\requirements.txt
backend\.venv\Scripts\python.exe -m pip check
Set-Location frontend
npm.cmd ci
Set-Location ..
```

The pure-Python SQLAlchemy install workaround is documented in the project's requirements and README for its managed Windows setup. Use the existing virtual environment if already configured. Do not overwrite existing local environment values during discovery or upgrades.

The backend defaults to SQLite for local development. For PostgreSQL deployments, set `DATABASE_URL` to a `postgresql://` or legacy `postgres://` connection string. The engine selects the pinned psycopg 3 driver automatically. Never commit production connection strings.

## Configuration

Actual settings are loaded by `backend/app/core/config.py` from process environment and the absolute backend/.env path. The root .env.example is a separate template; backend/.env.example lists all current settings. Keep the real config private.

| Variable | Meaning and source-code default |
|---|---|
| DATABASE_URL | SQLite backend/studentpulse.db |
| JWT_SECRET_KEY | Random per-process fallback; configure a stable strong value of at least 32 characters locally |
| ACCESS_TOKEN_EXPIRE_MINUTES | 30 (1–10080) |
| FRONTEND_ORIGIN | http://localhost:5173 (comma-separated CORS origins) |
| GEMINI_API_KEY | Optional SecretStr, backend only |
| GEMINI_MODEL | gemini-3.5-flash-lite |
| GEMINI_TIMEOUT_SECONDS | 45 (5–120) |
| AI_REQUESTS_PER_MINUTE | 20 (1–120) |
| DEMO_STUDENT_EMAIL / DEMO_STUDENT_PASSWORD | Demo identity, with random fallback password unless configured |
| READINESS_WEIGHT_ACADEMIC / SKILLS / PROJECTS / INTERVIEWS / LEARNING | 25 / 35 / 20 / 10 / 10; each 0–100 and total positive |
| VITE_API_BASE_URL | Frontend public API endpoint, default http://localhost:8000/api/v1 |

Vite exposes VITE_ variables to the browser. Only configure non-secret frontend values there. Startup seeds demo data and adds missing SQLite fields. For fresh demo sign-in, set a known private demo password before the first startup. Existing demo-account behavior depends on seed logic.

## Run locally

Backend terminal at project root:

```powershell
backend\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --reload
```

Frontend terminal:

```powershell
Set-Location frontend
npm.cmd run dev
```

Open http://localhost:5173, health http://127.0.0.1:8000/api/health and interactive API http://127.0.0.1:8000/docs. Use a matching FRONTEND_ORIGIN when the Vite host/port changes.

Optional account-specific Gemini model discovery (requires configured key and network):

```powershell
backend\.venv\Scripts\python.exe backend\scripts\list_gemini_models.py
```

## Checks

```powershell
# From repository root
backend\.venv\Scripts\python.exe -m pip check
backend\.venv\Scripts\python.exe -m pytest backend\tests -q
Set-Location frontend
npm.cmd run lint
npm.cmd run build
npm.cmd run preview
```

Tests use temporary SQLite engines, dependency override for get_db, test client and skip_database_initialization. Most Gemini tests monkeypatch SDK or workflow calls. The dynamic follow-up test currently calls initial question generation without a mock; to avoid a live call when running it on a configured machine, set a whitespace-only GEMINI_API_KEY in the test process (the service treats it as missing). Restore the shell environment afterward. Test suites exercise database/seed, core APIs/auth/ownership/calculations, AI validation/errors and persistence, plus final CRUD/export/migrations/learning goals and interview additions. No frontend test script is defined. The Vite preview command serves the built static app for review.

On managed Windows, the test client needs a local loopback socket for asyncio. If the default pytest temp/cache directories are inaccessible, use a fresh unique temporary path and disable the pytest cache provider. The discovery run used isolated environment overrides (including DATABASE_URL pointing to in-memory SQLite) and temporary fixtures. See [KNOWN_ISSUES.md](KNOWN_ISSUES.md) for observed results.

For feature work, run affected tests and relevant full checks; use [demo-checklist.md](demo-checklist.md) to manually verify browser paths, responsive sizes and accessibility. Check microphone/camera permission granted/denied and speech support when touching the simulator. Mock provider use for regression tests; treat live AI and browser functionality as separate verification.

## Development conventions

Read AGENTS.md before changes. Extend existing API routes, schemas and models rather than duplicating them. Resolve student ownership in every backend query. Follow the existing UI theme, shared controls, auth and Axios error handling. Keep input/output contracts stable and validate old data against new schema shapes. Make database changes idempotent and forward-compatible; preserve user rows. When editing AI workflows, validate structured output independently of provider schema and keep provider errors sanitized. Update the relevant reference docs when contracts change.

## Build and deployment

`npm.cmd run build` invokes Vite and outputs frontend/dist. Static hosting must support BrowserRouter fallback for client routes. Backend can be served as ASGI via Uvicorn; configure CORS and API base URL to match the host. The application defaults to SQLite locally and supports PostgreSQL through `DATABASE_URL`. Existing code is oriented toward a local single-instance setup. No checked-in Docker, CI/CD, release or production hosting configuration exists. Keep database storage persistent and use a stable JWT secret for any deployment, secure transport and appropriate rate limits.
