# StudentPulse AI

**AI-Powered Student Success, Skill & Career Readiness Platform.**

The UI uses the supplied KIET University logo and campus photograph with a navy, teal, orange, and soft-white palette. StudentPulse AI is an independent student innovation project using KIET University visual context; it is not an official university-owned or endorsed service.

StudentPulse AI helps students connect academic performance, self-assessed skills, portfolio work, interview practice, learning progress, and career goals. The authenticated workspace keeps its dark navy sidebar and light content area, updated with the KIET-inspired navy, teal, orange, and soft-white palette.

The public marketing site is served at `/`. Sign in or create an account to enter the authenticated student workspace at `/app`.

## Features

- Registration, login, protected routes, logout and per-student data ownership.
- Student profile and actual-record dashboard with an explainable indicative readiness score.
- Academic records and charts; role benchmarks and skill-gap analysis.
- Gemini student analysis, personalized roadmaps, recommendations, practice questions, and answer feedback. Gemini API keys are backend-only.
- Projects with status, category, technology, skill, link and date tracking.
- Certifications with issuer, category, credential reference and dates. Student-entered credentials are labeled self-reported; there is no independent verification integration.
- Progress charts, activity history, editable learning goals, and per-session interview review.
- JSON data export for the authenticated student.
- New registrations start with empty personal records. Fictional sample records belong only to the explicitly identified demo account.
- Public product tour with feature navigation, onboarding overview, and clear independent-project institutional context.

## Technology stack

- Frontend: React, Vite, JavaScript, Tailwind CSS v4, React Router, Axios, Recharts and Lucide React.
- Backend: Python, FastAPI, Pydantic, SQLAlchemy and the official `google-genai` SDK.
- Database: SQLite.

## Architecture and data flow

The React app calls authenticated FastAPI routes through the shared Axios client. FastAPI derives the student ID from the JWT, validates requests, and queries SQLite through SQLAlchemy. AI workflows gather a minimized set of the current student's records and call Gemini from the backend only. Structured outputs are validated before persistence. Roadmaps, tasks, interview answers/evaluations, goals, projects and certifications remain owned by the authenticated student.

SQLite startup is non-destructive: missing tables are created and idempotent `ADD COLUMN` migrations extend existing project, certification and interview tables. Existing rows are preserved. See [`docs/database-schema.md`](docs/database-schema.md).

## Folder structure

```text
StudentPulse-AI/
├─ backend/
│  ├─ app/
│  │  ├─ api/routes/       # FastAPI route modules
│  │  ├─ core/             # Settings and security
│  │  ├─ db/               # SQLite sessions, seed, safe schema additions
│  │  ├─ models/           # SQLAlchemy entities
│  │  ├─ schemas/          # Pydantic request/response models
│  │  └─ services/         # Analytics, Gemini, rate limiting and workflows
│  ├─ scripts/             # Operator utilities, including model discovery
│  ├─ tests/               # API, database and feature tests
│  ├─ .env.example
│  └─ requirements.txt
├─ docs/                   # Requirements, API/schema docs and design reference
└─ frontend/
   ├─ src/api/             # Shared Axios client
   ├─ src/auth/            # In-memory token and protected routes
   ├─ src/components/      # Shared UI components
   ├─ src/features/        # Dashboard and student modules
   ├─ src/layout/          # Responsive app shell and navigation
   └─ src/pages/           # Profile, settings and authentication pages
```

## Requirements

- Windows 10/11 and PowerShell
- Node.js 24.20.0
- Python 3.14.7
- A Gemini API key for live Gemini features (optional for local non-AI features)

## Setup

Run PowerShell from the project root. Preserve an existing local config file; create it only if it does not already exist:

```powershell
if (-not (Test-Path backend\.env)) { Copy-Item backend\.env.example backend\.env }
```

Edit `backend\.env` and set `GEMINI_API_KEY`, `GEMINI_MODEL`, and a strong local `JWT_SECRET_KEY`. The example contains placeholders. Keep the real key only in `backend\.env`; `.gitignore` excludes it. The frontend must never receive Gemini credentials.

Install frontend dependencies:

```powershell
Set-Location frontend
npm.cmd install
Set-Location ..
```

Create/install the Python environment (the project includes a local `.venv` on the current setup):

```powershell
py -3.14 -m venv backend\.venv
$env:DISABLE_SQLALCHEMY_CEXT = "1"
backend\.venv\Scripts\python.exe -m pip install --no-binary=SQLAlchemy -r backend\requirements.txt
backend\.venv\Scripts\python.exe -m pip check
```

The default SQLite file is `backend\studentpulse.db`. Startup applies safe, repeatable schema additions without deleting the database or its rows. Fictional demo information remains under a clearly identified demo account; new accounts do not receive it.

## Gemini configuration

Set `GEMINI_API_KEY` and an account-available `GEMINI_MODEL` in `backend\.env`. To discover supported models and token limits using the configured account:

```powershell
backend\.venv\Scripts\python.exe backend\scripts\list_gemini_models.py
```

The Phase 5 discovery snapshot is in [`docs/gemini-model-discovery.md`](docs/gemini-model-discovery.md). Rate limiting is controlled by `AI_REQUESTS_PER_MINUTE`; request timeouts use `GEMINI_TIMEOUT_SECONDS`. If Gemini is unavailable, the roadmap page reports the error and separately offers a record-derived rule-based demo plan. Demo output is never labeled as Gemini output.

## Run the application

Backend terminal (from project root):

```powershell
backend\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --reload
```

Frontend terminal:

```powershell
Set-Location frontend
npm.cmd run dev
```

Vite normally serves <http://localhost:5173>. The API serves at <http://127.0.0.1:8000>, health at `/api/health`, and Swagger UI at `/docs`.

## Demo account

FastAPI startup idempotently seeds a fictional account controlled by `DEMO_STUDENT_EMAIL` and `DEMO_STUDENT_PASSWORD` in the backend environment configuration. Set a private demo password in `backend\.env` before first startup if you need to sign in to the demo account. Without one, the backend uses a random per-process fallback that is not printed or exposed; configure a known local demo password before seeding if demo login is required. Do not reuse it for personal accounts or expose the demo environment publicly. The account is marked as demo in the UI and API. Newly registered accounts remain separate and empty.

## Tests and checks

```powershell
backend\.venv\Scripts\python.exe -m pytest backend\tests -q
backend\.venv\Scripts\python.exe -m pip check
Set-Location frontend
npm.cmd run lint
npm.cmd run build
```

## Known limitations

- Password change and email change are unavailable until secure verification and session rotation workflows are implemented.
- Certification links are self-reported; the app does not contact issuers to verify credentials.
- Gemini feedback is educational practice guidance, not a hiring decision. Rate limiting is in-process and intended for this single-instance student project, not a multi-instance deployment.
- The interface is responsive by layout breakpoints. Browser automation was unavailable in the development environment; use the manual demonstration checklist before presenting.
- Gemini availability can vary. The configured model was verified for live generation; the roadmap's provider schema was simplified after Gemini rejected the original complex schema, but a temporary provider HTTP 503 prevented confirming a successful live roadmap run during the KIET rebrand repair. See [`docs/gemini-model-discovery.md`](docs/gemini-model-discovery.md) for exact test results.

## Documentation

- Full product requirements: [`docs/MASTER_PROMPT.md`](docs/MASTER_PROMPT.md)
- API routes: [`docs/api-endpoints.md`](docs/api-endpoints.md)
- Database and safe SQLite updates: [`docs/database-schema.md`](docs/database-schema.md)
- Gemini discovery: [`docs/gemini-model-discovery.md`](docs/gemini-model-discovery.md)
- Final demonstration walkthrough: [`docs/demo-checklist.md`](docs/demo-checklist.md)
