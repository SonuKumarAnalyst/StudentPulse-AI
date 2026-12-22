# StudentPulse AI API endpoints

Base URL: `http://127.0.0.1:8000`. All application routes are under `/api/v1`. Protected routes require `Authorization: Bearer <access_token>`. Swagger UI is at `/docs`.

## Public and account routes

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Process health. |
| POST | `/api/v1/auth/register` | Register a student, hash the password, and return a token. |
| POST | `/api/v1/auth/login` | Verify credentials and return a JWT. |
| POST | `/api/v1/auth/logout` | Revoke the current JWT; the client should also discard its token. |
| GET | `/api/v1/auth/me` | Current authenticated student profile. |
| GET | `/api/v1/profile/me` | Read profile. |
| PATCH | `/api/v1/profile/me` | Update the current student's profile. |
| GET | `/api/v1/profile/export` | Download a JSON payload containing only the authenticated student's profile and records. |

## Student data routes


| Area | Methods and paths |
|---|---|
| Academics | `GET/POST /academics/subjects`; `GET/PATCH/DELETE /academics/subjects/{subject_id}`; `GET/POST /academics/subjects/{subject_id}/records`; `PATCH/DELETE /academics/subjects/{subject_id}/records/{record_id}`; `GET /academics/summary`. |
| Skills | `GET/POST /skills`; `GET/PATCH/DELETE /skills/{skill_id}`; `GET /skill-gaps?role_id=...`. Skill changes create progress-history entries. |
| Career roles | `GET/POST /career-roles`; `GET/PATCH/DELETE /career-roles/{role_id}`; `GET/POST /career-roles/{role_id}/requirements`; `PATCH/DELETE /career-roles/requirements/{requirement_id}`. Shared templates are read-only. |
| Projects | `GET/POST /projects`; `GET/PATCH/DELETE /projects/{project_id}`. Fields include category, technologies, status, skills demonstrated, GitHub/live links, and dates. |
| Certifications | `GET/POST /certifications`; `GET/PATCH/DELETE /certifications/{certification_id}`. Credentials remain `self_reported`; the app does not independently verify them. |
| Roadmaps | `GET/POST /roadmaps`; `GET/PATCH/DELETE /roadmaps/{plan_id}`; `GET/POST /roadmaps/{plan_id}/tasks`; `GET/PATCH/DELETE /roadmaps/{plan_id}/tasks/{task_id}`; `GET /roadmaps/tasks`. Plan JSON is Pydantic-validated. Task completion writes progress history. |
| Progress | `GET /progress`; `GET /progress/summary`; `GET/POST /progress/goals`; `PATCH/DELETE /progress/goals/{goal_id}`. Progress history is append-only; goals are student-owned. |
| Interview practice | `GET/POST /interviews/sessions`; `GET/DELETE /interviews/sessions/{session_id}`; `POST /interviews/sessions/{session_id}/answers`; `POST /interviews/sessions/{session_id}/answers/evaluate`; `POST /interviews/sessions/{session_id}/follow-up`; `GET /interviews/sessions/{session_id}/summary`. |
| Dashboard | `GET /dashboard/summary` returns computed student-owned metrics and explicitly lists missing readiness components. |

Interview generation and session creation accept additive `interview_mode` (`text`, `voice`, or `in_person`) and `answer_mode` values. In-person webcam and browser speech state are client-only and are not uploaded or stored by the API.

## Gemini AI routes

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/v1/ai/analyze` | Generate a Pydantic-validated analysis from the authenticated student's saved profile, academic records, skills, role benchmark, projects, and certifications. |
| GET | `/api/v1/ai/recommendations?plan_id=...` | Read recommendations from the student's saved Gemini roadmap; omitting `plan_id` selects their latest Gemini roadmap. |
| POST | `/api/v1/roadmaps/generate` | Generate and persist a personalized roadmap and weekly learning tasks using the selected saved career goal. |
| POST | `/api/v1/roadmaps/generate-demo` | Create and persist a visibly labeled deterministic fallback from the student's saved skill-gap and academic records when Gemini is unavailable. |
| GET | `/api/v1/roadmaps` | List only the current student's saved plans. |
| GET | `/api/v1/roadmaps/{plan_id}` | Read an owned plan. |
| GET/PATCH | `/api/v1/roadmaps/{plan_id}/tasks/{task_id}` | Read/update an owned task, including marking it complete or pending. |
| POST | `/api/v1/interviews/questions` | Generate a requested number of structured role-specific technical or behavioral questions at the selected difficulty and save a practice session. |
| POST | `/api/v1/interviews/sessions/{session_id}/answers/evaluate` | Evaluate a submitted answer using the matching technical or behavioral rubric; persist answer and structured Gemini feedback in the owned session. |
| GET | `/api/v1/interviews/sessions/{session_id}/summary` | Summarize saved answer scores, strong/weak question indexes, and concepts to practice. |

Gemini model discovery is an operator command (`backend/scripts/list_gemini_models.py`), not a public API route. Gemini analysis, roadmap, question, and answer-evaluation requests are rate-limited per student per process; the limit is controlled by `AI_REQUESTS_PER_MINUTE`. API keys remain in backend environment configuration.

## Errors and validation

FastAPI returns 422 for invalid input, 401 for missing/invalid authentication, 404 for inaccessible or missing student-owned records, 403 for attempts to modify shared role templates, and 409 for database uniqueness conflicts. Successful creates use 201; deletes and logout use 204.

Gemini provider failures are sanitized and categorized. Provider HTTP 400 (invalid request/schema), 401 (API-key authentication), 403 (permission), and 404 (model access) are returned as upstream 502 responses with distinct messages; provider 429 remains 429; temporary provider 503 and request timeouts remain distinguishable. Provider response bodies and credentials are never returned to the frontend.
