# StudentPulse AI project context

## Product

StudentPulse AI is an independent student innovation project using KIET University visual context. Its goal is to connect a student's education, assessment marks, self-assessed technical/soft skills, portfolio, career direction, interview practice and learning progress in a single workspace. It provides an indicative readiness metric and educational Gemini guidance. New registrations have empty personal records. A separate labeled fictional demo student is seeded at backend startup.

Repository: [StudentPulse-AI](https://github.com/SonuKumarAnalyst/StudentPulse-AI). This documentation describes the local working tree, including existing in-progress interview and Career Twin changes, as inspected on 2026-12-21.

## Technology stack

| Layer | Manifest-defined technology |
|---|---|
| Browser | React 19.3, React DOM, JavaScript/JSX, React Router DOM 7.18, Axios 1.21 |
| Build and UI | Vite 8.3, React Vite plugin, Tailwind CSS 4.3, Oxlint 1.90, Lucide React 1.76, Recharts 3.11 |
| Server | Python, FastAPI 0.165.0, Pydantic 2.14.3, pydantic-settings 2.16.3, SQLAlchemy 2.1.9 |
| Authentication | PyJWT 2.15.1, pwdlib[argon2] 0.4.2 |
| AI | Official google-genai 3.6.1 SDK |
| Data and tests | SQLite, pytest 9.2.0, httpx 0.28.1 |

Exact declared dependency versions are in `frontend/package.json`, `frontend/package-lock.json` and `backend/requirements.txt`. See [development guide](DEVELOPMENT_GUIDE.md).

## Repository layout

```text
StudentPulse-AI/
  .env.example, .gitignore, README.md, AGENTS.md
  backend/
    .env.example, requirements.txt
    app/
      main.py
      api/             deps.py, errors.py, routes/
        routes/        auth, profile, academics, skills, career_roles,
                       projects, certifications, roadmaps, interviews,
                       progress, dashboard, ai
      core/            config.py, security.py
      db/              session.py, initialize.py, migrations.py
      models/          base.py, entities.py
      schemas/         entities.py, gemini_responses.py
      services/        analytics, student_context, ai_workflows,
                       gemini, rate_limit, demo_workflows
    scripts/           list_gemini_models.py
    tests/             conftest.py, test_database.py, test_phase2_api.py,
                       test_phase5_ai.py, test_final_features.py
  frontend/
    index.html, package.json, package-lock.json, vite.config.js,
    .oxlintrc.json, .gitignore, README.md
    public/            favicon.svg, icons.svg, images/
    src/
      main.jsx, App.jsx, index.css, App.css
      api/             client.js
      auth/            AuthContext.jsx, authContext.js, useAuth.js, RouteGuards.jsx
      components/
        ui/            Button, Card, Field, Status
        navigation/    AppTopbar, CommandPalette
        motion/        MotionSystem
      layout/          AppShell.jsx, Sidebar.jsx, navigation.js
      pages/           Landing, Login, Register, AuthLayout, Profile, Settings
      features/
        academics/     AcademicPage
        dashboard/     DashboardPage, DashboardWidgets
        skills/        SkillsPage
        roadmaps/      CareerRoadmapPage
        projects/      ProjectsPage (also certifications)
        interviews/    InterviewWorkspacePage, InPersonInterviewRoom
        progress/      ProgressPage
        career-twin/   CareerTwinPage
      assets/          starter SVGs and hero.png
      app/, lib/, styles/ and several feature folders (placeholder .gitkeep files)
  docs/
    MASTER_PROMPT.md, api-endpoints.md, database-schema.md,
    gemini-model-discovery.md, demo-checklist.md, dashboard-reference.png
    PROJECT_CONTEXT.md, ARCHITECTURE.md, FEATURE_MAP.md, API_REFERENCE.md,
    DATABASE_REFERENCE.md, DEVELOPMENT_GUIDE.md, KNOWN_ISSUES.md
```

Placeholder feature directories include auth, profile, roadmap (singular), certifications and interview-prep. Active implementations live in the paths above. Public assets include the KIET logo and campus photo and the AI interviewer SVG. Local ignored directories/files include `.git`, pytest caches, Python caches, `backend/.venv`, `backend/.env`, `backend/studentpulse.db`, `frontend/node_modules`, and `frontend/dist`.

## Current capabilities

The public landing page leads to registration/login. Authenticated routes cover overview, profile, academics, skills and role gap analysis, roadmap and AI analysis, projects/certifications, interviews (text, voice and simulated in-person), progress/goals, Career Twin role evidence and what-if comparison, and settings/data export. The [feature map](FEATURE_MAP.md) describes implementation boundaries, and [known issues](KNOWN_ISSUES.md) records gaps.

The SPA sends JSON to FastAPI through a shared bearer-token Axios client. FastAPI validates inputs, resolves ownership, performs business logic and database operations through request-scoped SQLAlchemy sessions. Gemini receives a minimized context from the backend and returns structured, validated data.

## Conventions

- URL paths and JSON fields are snake_case where defined by the API; React components use PascalCase. Routes are under `/api/v1` except health.
- Student ownership is enforced by server dependencies and queries. Shared role templates have special read-only semantics.
- Use UTC timestamps, explicit source labels (`manual`, `demo`, `gemini`), empty states and accurate missing-data descriptions. Treat skill levels and credentials as student-reported.
- Keep credentials in backend-local configuration. Preserve local SQLite data using idempotent schema additions.
- Use the KIET theme, existing UI primitives, layout and error/loading patterns. Reuse the current API client.

## Documentation navigation

| Document | Purpose |
|---|---|
| [Architecture](ARCHITECTURE.md) | Runtime structure and data flows |
| [Feature map](FEATURE_MAP.md) | Routes, code ownership, tests and dependencies |
| [API reference](API_REFERENCE.md) | Endpoint contracts and schema names |
| [Database reference](DATABASE_REFERENCE.md) | ORM fields, keys, constraints and migrations |
| [Development guide](DEVELOPMENT_GUIDE.md) | Local setup and verification |
| [Known issues](KNOWN_ISSUES.md) | Verified code gaps and test findings |

Existing [product requirements](MASTER_PROMPT.md), [demo checklist](demo-checklist.md), [Gemini discovery notes](gemini-model-discovery.md), [API overview](api-endpoints.md) and [schema overview](database-schema.md) remain useful for product history and demonstration.
