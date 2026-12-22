# Feature map

All frontend paths below are relative to `frontend/src/`. Route modules are in `backend/app/api/routes/`, models in `models/entities.py` and schemas in `schemas/entities.py`. All listed application API paths begin with `/api/v1`; see the [API reference](API_REFERENCE.md) for individual methods and schemas.

| Feature and route | Frontend | Backend and API | Models and services | Existing test coverage |
|---|---|---|---|---|
| Landing / | `pages/LandingPage.jsx`, motion components, KIET assets | Public browser route | None | Manual demo checklist |
| Registration/login/logout | `pages/LoginPage.jsx`, `RegisterPage.jsx`, `AuthLayout.jsx`, `auth/*`, `api/client.js` | `auth.py`: register, login, logout, me | Student, RevokedToken; security, deps | phase2 auth/health, final fresh registration |
| Profile /profile | `pages/ProfilePage.jsx`, Field, Status, AuthContext | `profile.py`: GET/PATCH me | Student; role selection drives gaps and AI context | phase2 auth; phase5 AI context |
| Dashboard /app | `features/dashboard/DashboardPage.jsx`, `DashboardWidgets.jsx` (readiness, metrics, academic, skills, career goal, plan, activity) | `dashboard.py` summary, `progress.py` summary | Student, AcademicSubject/Record, Skill, CareerRole/Requirement, Project, Certification, RecommendationPlan, RoadmapTask, InterviewPracticeSession, ProgressRecord; analytics | phase2 dashboard, final fresh student |
| Academics /academics | `features/academics/AcademicPage.jsx` (weighted subject comparison, per-subject assessment history, searchable subject records, CRUD) | `academics.py`: subject/assessment CRUD, summary | AcademicSubject, AcademicRecord | phase2 academic validation/isolation; database relationship and persistence |
| Skills /skills | `features/skills/SkillsPage.jsx` (role picker, assessment form, gap chart) | `skills.py` CRUD and gap analysis; `career_roles.py` role/requirement CRUD; profile PATCH | Skill, CareerRole, RoleSkillRequirement, ProgressRecord, Student | phase2 role ownership/skill gaps; phase5 context |
| AI roadmap /roadmap | `features/roadmaps/CareerRoadmapPage.jsx` | `roadmaps.py` list, generate, generate-demo, plan/task CRUD; `ai.py` analyze, recommendations; dashboard/profile reads | RecommendationPlan, RoadmapTask, ProgressRecord, Student, role benchmark; student_context, ai_workflows, gemini, rate_limit, demo_workflows | phase5 provider validation, generation, fallback and ownership; phase2 task tracking |
| Portfolio /projects | `features/projects/ProjectsPage.jsx` (projects and certifications, forms/search/filter) | `projects.py`, `certifications.py` CRUD | Project, Certification | final CRUD, dates, isolation, verification status, migrations |
| Interview preparation /interviews | `features/interviews/InterviewWorkspacePage.jsx` (setup, room, report, saved history) | `interviews.py` sessions, questions, answers, evaluate, summary, follow-up | InterviewPracticeSession, CareerRole; student_context, ai_workflows, gemini, rate_limit | phase5 generation/settings; final evaluation/summary/ownership/error/follow-up |
| Interview simulator /interviews | `InterviewWorkspacePage.jsx`, `InPersonInterviewRoom.jsx`, public interviewer SVG | Same interview routes; browser speech recognition/synthesis and camera preview | Same interview session with mode/configuration and per-question metadata in feedback JSON | final in-person configuration, dynamic follow-up; media workflow requires browser test |
| Progress /progress | `features/progress/ProgressPage.jsx` (charts, activity and editable goals) | `progress.py` history, summary, goals CRUD; skills and roadmap task mutations write history | ProgressRecord, LearningGoal, Skill, RoadmapTask, academic/project/certification/interview data | phase2 integration; final learning goal CRUD/ownership |
| Settings /settings | `pages/SettingsPage.jsx`, AuthContext | `profile.py` export, `auth.py` logout | Student and exported owned entities, RevokedToken | final export isolation; phase2 authentication |
| Career Twin /career-twin | `features/career-twin/CareerTwinPage.jsx` | Existing profile, dashboard, career-roles, skills, skill-gaps, progress, projects, certifications, interviews | Existing models and computed role alignment; hypothetical levels held in React state | Existing endpoint tests; no dedicated Career Twin test |

## Workflow traces and implementation status

### Account and profile

Register/Login form calls AuthProvider then the shared client. Auth routes validate StudentCreate/LoginRequest and return TokenOut with safe StudentOut. Auth context holds user state and route guards mount the workspace. Profile loads and patches the authenticated student with StudentProfileUpdate and refreshes context. The visible profile excludes email editing; changing email is nevertheless possible via the current API (see [known issues](KNOWN_ISSUES.md)). Password reset/change and refresh tokens are absent.

### Dashboard

Dashboard fetches dashboard and progress summaries using Promise.allSettled. Analytics reads only the student's rows and returns component scores, normalized readiness, activity, portfolio status, roadmap progress, gaps, and career/profile context. Widgets display loaded metrics or empty states, and link to input modules. The score is indicative. No analytics snapshots table exists.

### Academics

The AcademicPage fetches subjects and summary in parallel, then fetches each subject's records. Forms send SubjectCreate/Update and AcademicRecordCreate/Update; routes check subject and record ownership and maximum marks. Subject deletion cascades records. The summary recomputes weighted percentages and lower-average subjects from persisted marks. The page compares weighted subject averages, shows individual assessment percentages over the selected subject's dated history (using record creation time when no assessment date exists), and supports searching saved subjects and assessments. The comparisons are descriptive and do not assign external grade bands or predict outcomes.

### Skills and benchmarks

SkillsPage reads skills, available roles and profile. Selecting a role patches the student's career-goal name, updates auth state, then calls `/skill-gaps?role_id=...`. The API compares assessed 1–5 levels with benchmark requirements, distinguishes missing assessments and shows capped assessed-only alignment. Skill writes append history when initially created or proficiency changes. Personal role and requirement editing endpoints exist; the current page exposes selection and skill CRUD, with no full benchmark editor.

### Roadmaps and recommendations

CareerRoadmapPage reads profile/dashboard, plans, selected plan/tasks and recommendation details. It requests AI analysis or generates a roadmap from the selected role, then reloads the saved plan. Gemini responses are validated before plan/task persistence; demo generation is available as an explicitly labeled separate action. Task completion/reopening writes a ProgressRecord. Generated weekly objectives, projects, resources, milestones and recommendations are presented. Manual plan/task CRUD endpoints exist, while the UI centers on generation, viewing and task completion.

### Projects and certifications

ProjectsPage manages both portfolios. Comma-delimited fields are converted to arrays and empty optional dates/URLs to null. Routes validate URLs/date order, ownership and statuses; certifications default to self_reported. Dashboard and progress update from the saved records on read. The projects page supports status/search filtering and certification anchor navigation. There is no issuer verification service.

### Interview preparation and simulator

The setup selects role, interview type, difficulty, duration (10/20/30 min mapped to 3/5/8 initial questions), focus area and text/voice/in-person mode. POST questions generates an owned session. A saved session can be reopened and deleted. Question-indexed drafts send answer text; plain saving clears corresponding older feedback. Evaluation persists answer first, calls Gemini for the appropriate technical/behavioral rubric, persists score and feedback, then frontend requests a dynamic follow-up. Follow-ups extend the session's question list with stable zero-based indexes. The report summarizes stored evaluations and strong/weak answers.

The in-person room simulates a face-to-face interview using an illustrated interviewer, browser speech synthesis, optional speech recognition and local webcam preview. It uses the same API and stored text/feedback; no video/audio upload endpoint or computer-vision evaluation exists. Duration is a client-side estimate. Browser support, permission states and camera cleanup require manual integration testing. See known issues for observed timer and navigation limitations.

### Progress

ProgressPage loads progress summary and goals. It groups skill history by timestamps and charts academic and interview trends. Goal forms create/update/delete owned LearningGoal rows; target attainment sets completion. The history endpoint is read-only and skill/task changes append records. Activity is assembled from current entities and limited to the latest 20 items.

### Settings and export

Settings displays the current auth-context student, AI data-use explanation, account sign-out and downloadable JSON export. Backend explicitly selects current-student records and serializes them with safe outputs. It exports profile, academic subjects/records, skills, projects, certifications, plans/tasks, learning goals and interviews. Personal roles, role requirements, progress history and revoked token records are absent from the export. There is no settings persistence model.

### Career Twin

CareerTwinPage gathers eight existing endpoint results and fetches skill gaps for the selected career role. It shows actual alignment, current evidence, missing/weak/strong role requirements, relevant actions and a what-if level simulator. Alignment uses capped proficiency/requirement averages and ignores unassessed requirements until a simulated value is supplied. Simulation does not mutate the Skill table and is reset from stored assessments. Selecting a role updates the profile goal. This module adds no new backend endpoint, table or Gemini call.
