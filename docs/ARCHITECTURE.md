# StudentPulse AI architecture

## Runtime

```mermaid
flowchart LR
  Browser["React SPA / Vite"] -->|"Axios JSON + bearer JWT"| API["FastAPI /api/v1"]
  API --> Auth["JWT + get_current_student"]
  Auth --> DB[("SQLite / SQLAlchemy")]
  API --> Schemas["Pydantic schemas"]
  API --> Services["Analytics / AI workflows"]
  Services --> DB
  Services --> Context["Student context + rate limiter"]
  Context --> Gemini["google-genai async API"]
  Gemini --> Schemas
  Schemas --> API
```

## Frontend

- `index.html` mounts `src/main.jsx`, which uses React StrictMode, BrowserRouter and AuthProvider. `App.jsx` defines public landing, public-only login/register, and a protected outlet wrapping AppShell. Feature routes are lazy loaded with a Suspense fallback and unknown paths redirect to the landing page.
- `auth/AuthContext.jsx` keeps student and session state with hooks. `authContext.js` defines context and `useAuth.js` reads it. `RouteGuards.jsx` redirects unauthenticated visitors to login and signed-in visitors away from auth pages. Auth state/token are memory-only and are lost on page reload.
- `api/client.js` sets the API base URL from `VITE_API_BASE_URL` (default localhost:8000/api/v1), JSON content type and 75-second timeout. A request interceptor adds the token, and a response interceptor clears an active session on HTTP 401. `getApiErrorMessage` handles validation details, timeout and connectivity.
- `layout/AppShell.jsx` renders responsive desktop sidebar and mobile drawer, sticky topbar, keyboard-controlled command palette and route outlet. Sidebar collapse preference uses localStorage. `layout/navigation.js` defines routes/labels/icons. `components/navigation` implements breadcrumbs and keyboard navigation.
- UI primitives in `components/ui` provide buttons, cards, fields and loading/error/empty/success states. `components/motion/MotionSystem.jsx` supports reveal, interactive cards and motion preferences. Pages use Tailwind utilities, `index.css` theme/CSS motion, and Recharts. `App.css` contains starter stylesheet rules; entry imports `index.css`. KIET navy, teal, orange and soft-white design tokens remap blue/violet/indigo/cyan families. Mobile grids and drawer use responsive utilities; reduced-motion CSS and focus styles are present.
- Features hold server snapshots and form state locally using useState, useEffect, useMemo and useCallback. They load multiple endpoints concurrently, refresh after mutations, display confirmation dialogs for deletion and show local status/error messages. There is no global server-state library or shared schema-based client form validator. HTML constraints and local checks complement server Pydantic validation.

## Backend

`backend/app/main.py` constructs FastAPI 0.2.0, configures CORS from comma-separated `FRONTEND_ORIGIN` (credentials, all methods, authorization/content-type headers), installs IntegrityError-to-409 handling, and includes twelve routers under `/api/v1`. Lifespan runs database initialization unless tests set the skip flag. Health and FastAPI OpenAPI/Swagger are available outside the prefix.

`api/deps.py` provides bearer-token authentication and shared role access checks. Each route handles validation, ownership, query/mutation and response serialization. `schemas/entities.py` holds Pydantic request/output models, including optional patch fields and rejection of explicit nulls for required database fields. `models/entities.py` declares fourteen SQLAlchemy tables. `db/session.py` builds the engine, enables SQLite foreign keys and closes request-scoped sessions. Most write routes commit and refresh explicitly. AI calls are async; other routes are synchronous. There is no worker, scheduler, job queue or background-task pipeline in source.

`core/config.py` obtains settings from backend-local environment; `core/security.py` handles password hashes and signed JWTs. `services/analytics.py` computes dashboard metrics, `student_context.py` gathers Gemini context, `ai_workflows.py` supplies prompts and workflow checks, `gemini.py` handles SDK, errors and validation, `rate_limit.py` tracks a sliding minute per student, and `demo_workflows.py` produces deterministic role-based plans.

## Account lifecycle

Profile PATCH rejects email changes until an ownership verification workflow exists. Personal role creation and renaming reject names already accessible to the student. Legacy name collisions resolve to the first template, then the lowest ID.

1. Login/Register sends credentials through the API client. Register validates and lowercases email, checks uniqueness and stores a pwdlib-recommended Argon2 hash in Student. Login verifies the stored hash.
2. The server issues HS256 JWT with string `sub` (student ID), unique `jti` and expiry. Default lifetime is 30 minutes. TokenOut contains only the token metadata and safe StudentOut.
3. AuthProvider accepts this session and the protected shell renders. Each subsequent route decodes/verifies the token, checks revocation by jti and loads the current student. Invalid/missing/expired/revoked tokens produce 401.
4. Route ownership filters include the authenticated ID. Shared role templates are accessible, personal roles only to owners, with template mutations rejected. Foreign IDs generally return 404. The client does not confer authorization.
5. Logout writes a RevokedToken and returns 204. Frontend clears session in finally even if logout fails. Startup removes expired revocations. There is no token refresh flow or account-role RBAC system.

## Database and data flow

Default storage is `backend/studentpulse.db`. SQLAlchemy creates missing tables, applies additive SQLite migrations and seeds only the demo account plus shared role templates. The [database reference](DATABASE_REFERENCE.md) details each relationship. Ownership flows from Student to subjects/records, skills, user roles, portfolio, plans/tasks, progress, interviews and goals. Role requirements are owned through their career role. Derived metrics are computed from these records on read.

Academic summary uses total obtained marks divided by total possible marks. Skills compare case-insensitive names against role requirements and average capped proficiency ratios across assessed requirements. The dashboard's configurable default weights are academic 25, skill alignment 35, projects/certifications 20, interview 10 and learning 10. Experience awards up to 20 points per in-progress/completed project or certification (capped 100); interview uses mean of session evaluation averages; learning uses completed task percentage. Missing components are excluded and the weighted sum is normalized by available weights. Progress summary joins current data and assessment history to calculate trends, counts and activity.

## Gemini integration

The backend uses `from google import genai` and the async client `client.aio.models.generate_content`. Configured `GEMINI_MODEL` defaults in source to `gemini-3.5-flash-lite`; account-specific availability is environment-dependent. The client strips any `models/` prefix, requests JSON with a Pydantic response schema, temperature 0.25 and maximum output tokens 8192. SDK and asyncio timeouts use the configured timeout (default 45s). The client is closed in finally.

Context is built using owned records: education profile (degree/course/semester, goal, interests, self-described level), actual assessments/marks, skills, role requirements/gaps, project descriptions/technologies/status, certification title/issuer/category/date, roadmap counts and interview summary scores. Names, email, internal IDs, credentials and URLs are excluded by field selection; free-text student fields can contain personal information. Interview evaluation and follow-up also send the submitted answer and question; follow-up includes answered question history. Prompts instruct the model to treat data as untrusted, use supplied facts, acknowledge gaps and avoid invented achievements or employment guarantees.

| Workflow | Entry and persistence |
|---|---|
| Student analysis | POST /ai/analyze builds context, validates StudentAnalysisResponse, replaces missing-information list with computed facts, returns data basis/timestamp. No stored analysis record. |
| Roadmap | POST /roadmaps/generate requires an accessible saved goal; uses compact GeminiRoadmapResponse, adapts and validates GeneratedRoadmap. Server canonicalizes factual overview and filters priority skills, saves RecommendationPlan with gemini source and tasks per weekly objective in one transaction. |
| Demo roadmap | POST /roadmaps/generate-demo uses saved context and deterministic rules, saves labeled demo plan/tasks. |
| Recommendations | GET /ai/recommendations reads PlanContent from an owned generated or demo plan; defaults to latest Gemini plan. |
| Interview questions | POST /interviews/questions validates count, type, difficulty, focus and role, saves question strings plus per-question metadata and mode configuration in session feedback JSON. |
| Interview evaluation | POST /interviews/sessions/{id}/answers/evaluate saves answer and clears its prior evaluation before provider call. On success saves validated rubric and score per question, and summaries/analytics derive from saved evaluations. |
| Interview follow-up | POST /interviews/sessions/{id}/follow-up uses current answer and previous answered questions, validates difficulty/source index/non-repetition checks, appends question and metadata to maintain stable indexes. Existing same-parent follow-up is returned on repeat. |

Rate limiting covers Gemini operations per student in one process (20 per minute by default, HTTP 429 and Retry-After). Gemini missing config or transport errors yield sanitized 503, timeout 504, bad response/schema and upstream 400/401/403/404 502, provider quota 429 and temporary unavailability 503. Provider bodies and input values are omitted from validation logging. The model-discovery helper is an operator script. See historical [model discovery notes](gemini-model-discovery.md).

## Deployment boundaries

Frontend build is Vite static output, with browser-history routes requiring SPA fallback on a host. Backend is an ASGI app served by Uvicorn. SQLite is local file-based. The repository has no CI workflow, container, production hosting, Alembic or deployment manifest. Live provider and browser media depend on their environment.
