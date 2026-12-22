<div align="center">
  <img src="frontend/public/images/kiet-logo.jpg" alt="StudentPulse AI visual identity" width="96">
  <h1>StudentPulse AI</h1>
  <p><strong>A student success workspace for academics, skills, career planning, and interview practice.</strong></p>
  <p>
    <a href="https://studentpulse-ai-1-0cnz.onrender.com">Live demo</a> ·
    <a href="https://studentpulse-ai-c1d1.onrender.com/docs">API docs</a> ·
    <a href="https://studentpulse-ai-c1d1.onrender.com/api/health">API health</a>
  </p>
  <p>
    <img alt="React" src="https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white">
    <img alt="Vite" src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white">
    <img alt="FastAPI" src="https://img.shields.io/badge/FastAPI-0.165-009688?logo=fastapi&logoColor=white">
    <img alt="Python" src="https://img.shields.io/badge/Python-3.14-3776AB?logo=python&logoColor=white">
    <img alt="PostgreSQL" src="https://img.shields.io/badge/Database-PostgreSQL-4169E1?logo=postgresql&logoColor=white">
    <img alt="Render" src="https://img.shields.io/badge/Hosted%20on-Render-46E3B7?logo=render&logoColor=111">
  </p>
</div>

StudentPulse AI brings a student's academic records, self-assessed skills, career interests, project evidence, interview practice, and learning goals into one responsive workspace. It turns those records into explainable progress views and practical next steps.

> **Educational prototype:** readiness and skill-alignment metrics are learning indicators, not hiring, placement, or employability predictions. Skills are self-assessed, and certifications are self-reported.

StudentPulse AI is an independent student innovation project using KIET University visual context. It is not an official university-owned or endorsed service. Screenshots in this README are illustrative and have been anonymized to remove account identifiers.

## Product tour

| Landing page | Sign in |
|---|---|
| ![StudentPulse AI landing page](docs/screenshots/landing.png) | ![Sign-in page](docs/screenshots/sign-in.png) |

| Create account | Student dashboard |
|---|---|
| ![Create account page](docs/screenshots/create-account.png) | ![Anonymized student dashboard](docs/screenshots/dashboard.png) |

| Student profile | Academic analysis |
|---|---|
| ![Anonymized student profile](docs/screenshots/profile.png) | ![Academic analysis charts](docs/screenshots/academic-analysis.png) |

| Skill gap analysis | Career roadmap |
|---|---|
| ![Role-based skill gap analysis](docs/screenshots/skill-gap-analysis.png) | ![Career roadmap and task progress](docs/screenshots/career-roadmap.png) |

| Interview studio | Career Twin |
|---|---|
| ![Interview preparation workspace](docs/screenshots/interview-studio.png) | ![Career Twin role alignment](docs/screenshots/career-twin.png) |

| Progress tracking | |
|---|---|
| ![Progress tracking charts](docs/screenshots/progress-tracking.png) | |

## What you can do

| Area | Capabilities |
|---|---|
| **Overview** | Review record-derived academic, skills, portfolio, interview, roadmap, and readiness summaries. Missing inputs are identified rather than treated as achievements. |
| **Profile** | Maintain education details, career direction, and interests. |
| **Academic Analysis** | Track subjects and assessment marks; compare weighted averages and review performance history. |
| **Skills and role benchmarks** | Record technical and soft-skill assessments on a 1–5 scale, compare them with career-role requirements, and distinguish unassessed skills from low scores. |
| **Career Roadmap** | Generate a Gemini-assisted learning plan or a separately labeled rule-based demo plan, then manage tasks and progress. |
| **Projects and certifications** | Track project status, technologies, demonstrated skills, links, and dates. Certifications are labeled self-reported. |
| **Interview Studio** | Practice text, voice, or simulated in-person interviews; revisit saved sessions and educational feedback. Camera video is a local preview and is not uploaded to the API. |
| **Career Twin** | Compare assessed skills with a selected role and use a temporary what-if simulator to explore hypothetical skill levels. Simulated values are not saved. |
| **Progress and goals** | Review skill, academic, interview, and roadmap trends; create and track learning goals. |
| **Privacy and export** | Use authenticated student-owned records and export the current account's supported data as JSON. |

## Technology

| Layer | Tools | Purpose |
|---|---|---|
| Frontend | React, JavaScript, Vite | Responsive single-page application and production builds |
| UI and charts | Tailwind CSS, Lucide React, Recharts | Shared styling, icons, and data visualizations |
| Client networking | Axios, React Router | API requests, route navigation, and protected views |
| Backend API | Python, FastAPI, Pydantic | Authenticated REST API and request/response validation |
| Persistence | SQLAlchemy, SQLite, PostgreSQL, psycopg 3 | Local development database and hosted PostgreSQL support |
| Authentication | PyJWT, pwdlib with Argon2 | Signed bearer tokens and password hashing |
| AI | Google GenAI SDK (Gemini) | Optional server-side analysis, roadmap, and interview workflows |
| Quality checks | pytest, HTTPX, Oxlint | Backend tests, API test client, and frontend linting |
| Hosting | Render, Neon | Static frontend, API service, and managed PostgreSQL for the demo deployment |

## How it works

```mermaid
flowchart LR
    Browser["React + Vite"] -->|"Axios JSON + bearer token"| API["FastAPI /api/v1"]
    API --> Auth["JWT authentication and ownership checks"]
    API --> ORM["Pydantic + SQLAlchemy"]
    ORM --> DB[("SQLite locally / PostgreSQL when configured")]
    API --> Services["Analytics and AI workflows"]
    Services --> DB
    Services --> Gemini["Gemini (server-side, optional)"]
```

The browser uses a shared Axios client. The API validates input, identifies the current student from the bearer token, and scopes personal records to that student. Gemini credentials stay on the server. AI workflows use selected student context and validate structured responses before saving supported results.

## Run locally

### Prerequisites

- Windows 10/11 with PowerShell (commands below target this setup)
- Node.js 24 and npm
- Python 3.14
- Gemini API key for live Gemini-powered features (optional for non-AI features)

### 1. Configure the backend

From the repository root, create a local environment file only if one does not already exist:

```powershell
if (-not (Test-Path backend\.env)) {
    Copy-Item backend\.env.example backend\.env
}
```

Edit `backend\.env` and set a strong `JWT_SECRET_KEY`. Add `GEMINI_API_KEY` and an account-available `GEMINI_MODEL` if you want to use Gemini features. Keep real values private; do not commit `.env` files.

### 2. Install dependencies

```powershell
py -3.14 -m venv backend\.venv
$env:DISABLE_SQLALCHEMY_CEXT = "1"
backend\.venv\Scripts\python.exe -m pip install --no-binary=SQLAlchemy -r backend\requirements.txt
backend\.venv\Scripts\python.exe -m pip check

Set-Location frontend
npm.cmd ci
Set-Location ..
```

The backend uses SQLite by default and stores its local database at `backend\studentpulse.db`. To use PostgreSQL, set `DATABASE_URL`; the backend selects the psycopg 3 driver for standard `postgresql://` and legacy `postgres://` URLs.

### 3. Start the API and frontend

Start the backend from the repository root:

```powershell
backend\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --reload
```

In a second terminal:

```powershell
Set-Location frontend
npm.cmd run dev
```

Open <http://localhost:5173>. The API is at <http://127.0.0.1:8000>, its health endpoint is <http://127.0.0.1:8000/api/health>, and interactive API documentation is at <http://127.0.0.1:8000/docs>.

## Configuration

| Variable | Used by | Notes |
|---|---|---|
| `DATABASE_URL` | Backend | Defaults to local SQLite. Set to a PostgreSQL connection string for hosted PostgreSQL. Treat the connection string as a secret. |
| `JWT_SECRET_KEY` | Backend | Configure a stable, strong secret for deployment. Never use a public example value. |
| `FRONTEND_ORIGIN` | Backend | Comma-separated allowed browser origins; set the exact deployed frontend origin for CORS. |
| `GEMINI_API_KEY` | Backend only | Optional secret for Gemini-powered features. Never put it in frontend variables. |
| `GEMINI_MODEL` | Backend | Select a model available to the configured Google AI account. |
| `VITE_API_BASE_URL` | Frontend build | Public API base URL, including `/api/v1`. Vite embeds `VITE_` values into browser assets; do not put secrets here. |
| `DEMO_STUDENT_EMAIL`, `DEMO_STUDENT_PASSWORD` | Backend | Optional demo-account configuration. Do not publish demo credentials or use demo accounts for private records. |

The root and backend `.env.example` files contain placeholders, not deployable secrets. Configure production values in the hosting provider's environment settings.

## Deployment

The public demo uses a Render Static Site for the frontend, a Render Web Service for FastAPI, and Neon PostgreSQL.

### Frontend Static Site

| Setting | Value |
|---|---|
| Root directory | `frontend` |
| Build command | `npm install && npm run build` |
| Publish directory | `dist` |
| Environment variable | `VITE_API_BASE_URL=https://studentpulse-ai-c1d1.onrender.com/api/v1` |

### Backend Web Service

| Setting | Value |
|---|---|
| Root directory | `backend` |
| Build command | `pip install -r requirements.txt` |
| Start command | `uvicorn app.main:app --host 0.0.0.0 --port $PORT` |
| Required configuration | `DATABASE_URL`, `JWT_SECRET_KEY`, and `FRONTEND_ORIGIN` |
| Optional AI configuration | `GEMINI_API_KEY` and `GEMINI_MODEL` |

Set `FRONTEND_ORIGIN` to the exact public origin of the Static Site (scheme and hostname only, without a path). After changing it, redeploy the backend. The live demo may take longer to respond after inactivity on a free hosting tier.

**Deployment note:** local development defaults to SQLite. For persistent hosted data, configure PostgreSQL and a managed database. The project does not currently include Alembic or a production migration history, so review schema changes carefully before evolving a live database.

## Tests and checks

Run from the repository root:

```powershell
backend\.venv\Scripts\python.exe -m pytest backend\tests -q
backend\.venv\Scripts\python.exe -m pip check

Set-Location frontend
npm.cmd run lint
npm.cmd run build
```

Backend tests use isolated test databases and mocked provider calls for most AI cases. No frontend automated test script is currently defined.

## Security, privacy, and project boundaries

- Never commit `.env`, API keys, JWT secrets, database URLs, or student records.
- `VITE_` variables are public after the frontend is built. Keep Gemini and database credentials in backend-only environment settings.
- The app enforces student ownership on authenticated data routes; do not use the public demo with private or important student records.
- Gemini calls are made from the backend. Selected student context and interview answers can be sent to Google for AI processing; avoid entering confidential information.
- Skills are student-assessed; certifications are self-reported. Readiness and alignment scores are explanatory learning metrics, not predictions.
- In-person interview practice uses browser speech/media capabilities. Camera video is a local preview; the app does not upload raw audio or video for evaluation.
- The application is an educational prototype, not a production student information system. Free hosting may sleep, and database persistence depends on the configured provider and plan.

## Documentation

| Document | What it covers |
|---|---|
| [Project context](docs/PROJECT_CONTEXT.md) | Product scope, stack, repository map, and conventions |
| [Architecture](docs/ARCHITECTURE.md) | Application structure, data flow, and AI boundaries |
| [Feature map](docs/FEATURE_MAP.md) | Feature routes, code ownership, and test coverage |
| [API reference](docs/API_REFERENCE.md) | Endpoints, request/response schemas, and errors |
| [Database reference](docs/DATABASE_REFERENCE.md) | Models, relationships, and schema details |
| [Development guide](docs/DEVELOPMENT_GUIDE.md) | Local setup, checks, configuration, and deployment notes |
| [Known issues](docs/KNOWN_ISSUES.md) | Verified limitations and areas needing further testing |
| [Demo checklist](docs/demo-checklist.md) | Suggested manual walkthrough |

## License and affiliation

No `LICENSE` file is currently included, so this repository does not grant reuse or redistribution rights by default. Add a license if you intend to permit reuse.

StudentPulse AI is an independent student innovation project. KIET University branding and campus imagery are used as visual context; this project is not affiliated with, owned by, or endorsed by the university.
