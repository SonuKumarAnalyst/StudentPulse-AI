# Known issues and limitations

This inventory comes from the existing local working tree. Application source was left intact during discovery. Code findings below are identified by concrete implementation paths and conditions. Browser-only behavior and concurrency risks are identified separately where runtime evidence is still needed.

## Previously confirmed issues

The fixes below have been applied during the security and reliability pass. Existing duplicate role names can still be ambiguous because the saved goal is a string. New duplicate accessible names are rejected and legacy resolution prefers templates, then the lowest ID. Existing records are preserved.

| Area | Resolution |
|---|---|
| Profile security | Reject email changes until a verification workflow exists. |
| Roadmap update | Persist the already serialized nested content. |
| Goal completion | Honor explicit completion changes and recalculate when progress changes. |
| Interview timer and drafts | Preserve countdown and other drafts during answer refresh. |
| Interview report | Restore the saved in-person mode when reopening. |
| Follow-up consistency | Save changed answers and invalidate their previous evaluation. Existing follow-up questions are retained. |
| Export coverage | Include personal role benchmarks with requirements and progress records. |
| Career Twin | Add command palette navigation and synchronize the shared student state. |
| Role identity | Reject new duplicate accessible names and make legacy lookup deterministic. |
| Portfolio null handling | Validate explicit nulls for required fields before persistence. |
| Demo seed identity | Preserve existing personal accounts and avoid renaming prior demo accounts. |
| Legacy migration index | Create the project status index idempotently. |
| Provider-dependent test | Use a manually created session for follow-up testing. |

## Historical findings

| Area | Existing behavior / defect | Evidence |
|---|---|---|
| Profile security | The UI and README describe email changes as unavailable, but the API accepts a different email through StudentProfileUpdate and writes it after a duplicate check. There is no current-password proof, email confirmation or session rotation on that path. | `backend/app/api/routes/profile.py` update_profile; `backend/app/schemas/entities.py` StudentProfileUpdate; `frontend/src/pages/ProfilePage.jsx` |
| Roadmap update | PATCH with content calls model_dump on the nested value that was already converted to dict by payload.model_dump. A content update can raise AttributeError; title-only updates avoid the problematic branch. | `backend/app/api/routes/roadmaps.py` update_plan |
| Goal completion | PATCH forces is_completed=True whenever current_value reaches target. Clicking “mark pending” on a reached target immediately sets it complete again; reducing current_value does not automatically clear an existing completion flag. | `backend/app/api/routes/progress.py` update_goal; `frontend/src/features/progress/ProgressPage.jsx` |
| Interview timer | openSession initializes configured duration and is called after each save/evaluation. The countdown therefore resets on every successful answer save as well as when reopening. It stops at zero but has no backend/session time limit. | `frontend/src/features/interviews/InterviewWorkspacePage.jsx` openSession, saveAnswer, timer effect |
| Interview drafts | openSession replaces the entire drafts object with stored answers after successful answer save. An unsaved draft on another question is lost at that point. | Same file, openSession and saveAnswer |
| Interview report | “Reopen room” always sets view=room, including for an in-person session; opening from saved-session history uses the stored mode correctly. | Same file, report render and openSession |
| Follow-up consistency | Direct follow-up request updates a saved answer but does not remove its pre-existing evaluation. A repeat request with changed answer returns the existing follow-up before saving it. The ordinary UI evaluates before generating follow-up; direct callers can produce stale feedback. | `backend/app/api/routes/interviews.py` generate_follow_up vs submit_answer/evaluate_answer |
| Export coverage | Settings provides a student data export, but personal career roles and their requirements and progress history are not selected for export. | `backend/app/api/routes/profile.py` export_student_data |
| Career Twin navigation/state | Career Twin is present in Sidebar navigation but missing from the hard-coded CommandPalette commands. Its role selection updates local profile, not the shared AuthContext student, so context-dependent views can retain the earlier goal. The SkillsPage updates both. | `frontend/src/layout/navigation.js`, `components/navigation/CommandPalette.jsx`, `features/career-twin/CareerTwinPage.jsx` |
| Role identity | Role names are not unique and career_goal is a name string. Personal roles can share a template's name; role resolution in analytics and student_context uses an unordered scalar name lookup. Different roles with the same name cannot be reliably distinguished by the saved goal. | `backend/app/models/entities.py` Student/CareerRole; `career_roles.py`, `analytics.py`, `student_context.py` |
| Portfolio null handling | ProjectUpdate only rejects explicit null for title/technologies despite category, status and skills_demonstrated being non-nullable columns. CertificationUpdate rejects null title but allows null category. These values can reach the database and fail with 409 integrity conflict instead of request validation. | `backend/app/schemas/entities.py` ProjectUpdate/CertificationUpdate; `backend/app/models/entities.py`; route assignment |
| Demo seed identity | Seed looks up any Student matching configured demo email before checking is_demo. Colliding with an existing real account suppresses demo creation; a new configured address can also rename the first prior demo and reset its password. Existing demo password is not updated when its email is unchanged. | `backend/app/db/initialize.py` seed_demo_data |
| Legacy migration index | Project.status is indexed in ORM metadata, but existing tables receive status only through ADD COLUMN and create_all does not retrofit indexes. | `backend/app/db/migrations.py`, Project mapping |
| Provider-dependent test | Dynamic follow-up test calls POST /interviews/questions before applying its follow-up mock and accepts only 201 or 503. With an intentionally invalid dummy key it received provider HTTP 400 mapped to API 502 and failed. With Gemini disabled the fallback manual-session path passed. This is a test isolation defect. | `backend/tests/test_final_features.py` test_dynamic_follow_up_persists_and_preserves_stable_indexes |

## Incomplete functionality and technical boundaries

- Memory-only authentication requires sign-in again after refreshing the SPA. No refresh token, password change/reset, verified email change, MFA or account-management RBAC is implemented. JWT fallback secret changes on process restart if not configured.
- Shared role benchmarks are seeded and personal role/requirement CRUD is supported by the API; the frontend has selection and skill assessment UI but no complete custom role editor. Skill levels are self-assessed.
- Readiness normalizes over assessed/available components. It can display a high value from limited evidence; use the included-weight and missing-data labels. Project/certification points are simple counts and do not verify competency. Certification verification is self-reported.
- Student analysis is returned to the page without its own persistence model. Generated recommendations are stored as plan JSON; manual plan editing is available through the API, while the current UI emphasizes generating and completing tasks.
- Gemini calls send free-text content and interview answers to the provider. The server strips dedicated identity/credential fields in context, but free-text values can contain personal information. The limiter is per student/process, and there is no login/registration-specific throttling in routes. Model availability and quota are environment-dependent.
- Simulated in-person interview uses browser media APIs, a local illustration and text-based evaluation. Video/audio is not uploaded to the backend, and there is no computer-vision assessment, server-enforced time limit, stored interview completion state or real-time Gemini audio/video connection.
- Career Twin hypothetical values are ephemeral and its alignment calculation uses benchmark data, not a separate Gemini workflow. No dedicated frontend automated tests exist for it.
- SQLite is local and migrations are limited to known additive columns. Existing indexes and constraints need explicit migration if changed. No production deployment or automated CI configuration is present.
- Historical Gemini notes document a live roadmap schema rejection, followed by schema simplification and temporary 503/validation failures. Successful live end-to-end roadmap and interview calls were not established in that historical run. See [gemini-model-discovery.md](gemini-model-discovery.md). Current discovery did not attempt live feature verification using real credentials; the unmocked test setup inadvertently attempted a provider request with a dummy key and fictional test data.

## Potential improvements requiring further testing

- Exercise parallel requests against the same interview session; JSON read-modify-write updates around asynchronous Gemini calls could overwrite concurrent changes. Add concurrency/idempotency regression coverage before changing persistence.
- Check browser lifecycle, recognition interim/final transcript handling, permissions, focus and media cleanup in all three interview modes, especially on navigation and report cancellation.
- Verify duplicate skill names across categories/case variants; gap analysis, analytics and student-context use different name lookup strategies and may choose different assessments.
- Add dedicated tests for email-change policy, nested roadmap PATCH, goal toggling, Career Twin state and navigation, existing-table indexes, and complete data export. A frontend integration test harness would enable regression coverage of media-independent flows.

## Verification baseline

The security and reliability pass passed all 44 backend tests in one run, including three new regression tests. Frontend lint and production build passed, with two existing React warnings. Pip check passed. Tests used temporary SQLite files and disabled Gemini. Browser interaction and live Gemini verification remain outstanding.

See [development guide](DEVELOPMENT_GUIDE.md) for commands. Results and scope are recorded here for the discovery run.

- Node.js 24.20.0, npm 11.19.0, Python 3.14.7 were present. Backend pip check reported no broken requirements.
- `npm.cmd ls --depth=0` exited 0; declared frontend dependencies are installed. npm reported extraneous @emnapi/core, @emnapi/runtime, @emnapi/wasi-threads, @napi-rs/wasm-runtime, @tybys/wasm-util and tslib packages. No dependency changes were made.
- Frontend Oxlint exited 0; two warnings were observed for React set-state-in-effect in CareerTwinPage and InterviewWorkspacePage. Vite production build exited 0 and generated dist, including both new feature chunks (2,616 transformed modules, 22.16 seconds). Vite reported plugin timing information.
- Backend full test run on 2026-12-21: 40 passed, 1 failed in 221.69 seconds. The sole failed test was `test_dynamic_follow_up_persists_and_preserves_stable_indexes` (expected 201/503 from initial question generation, received 502 mapped from provider HTTP 400). The test's mock is installed after this call.
- Targeted rerun of that same test with Gemini explicitly disabled: 1 passed in 13.31 seconds. Across the full suite and the isolated rerun, all 41 tests passed at least once. The full suite has not been repeated with the provider disabled.
- Environment recovery: the first sandbox run passed the two database tests then stalled in Python asyncio's Windows socketpair/loopback accept during TestClient setup. The outside-sandbox retry initially passed 15 unit tests but encountered 26 setup errors because pytest's default temporary directory was inaccessible. A fresh unique temp directory and disabled cache provider resolved these setup failures. All database operations used temporary test databases or the in-memory placeholder engine. The real database and actual secret values were not used in the test configuration.

Private local .env and SQLite row contents were excluded from inspection, as were dependencies/caches, full lockfile body, generated bundle contents and binary asset contents. The current live database, live Gemini service and browser interactions were not exercised.
