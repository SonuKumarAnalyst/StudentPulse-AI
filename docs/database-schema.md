# StudentPulse AI database schema

Phase 2 stores application data in SQLite through SQLAlchemy. Every student-owned row includes a `student_id` foreign key unless ownership is inherited through a parent row. UUIDs are not needed for this local foundation; integer primary keys are used consistently.

```mermaid
erDiagram
    STUDENTS ||--o{ ACADEMIC_SUBJECTS : owns
    STUDENTS ||--o{ ACADEMIC_RECORDS : owns
    ACADEMIC_SUBJECTS ||--o{ ACADEMIC_RECORDS : records
    STUDENTS ||--o{ SKILLS : assesses
    CAREER_ROLES ||--o{ ROLE_SKILL_REQUIREMENTS : defines
    STUDENTS o|--o{ CAREER_ROLES : customizes
    STUDENTS ||--o{ PROJECTS : owns
    STUDENTS ||--o{ CERTIFICATIONS : owns
    STUDENTS ||--o{ RECOMMENDATION_PLANS : receives
    CAREER_ROLES o|--o{ RECOMMENDATION_PLANS : targets
    RECOMMENDATION_PLANS ||--o{ ROADMAP_TASKS : contains
    STUDENTS ||--o{ ROADMAP_TASKS : tracks
    STUDENTS ||--o{ PROGRESS_RECORDS : records
    SKILLS o|--o{ PROGRESS_RECORDS : assessment_history
    ROADMAP_TASKS o|--o{ PROGRESS_RECORDS : completion_history
    STUDENTS ||--o{ INTERVIEW_PRACTICE_SESSIONS : practices
    CAREER_ROLES o|--o{ INTERVIEW_PRACTICE_SESSIONS : targets
    STUDENTS ||--o{ LEARNING_GOALS : tracks
    STUDENTS ||--o{ REVOKED_TOKENS : revokes
```

## Tables and important fields

| Table | Purpose and main fields |
|---|---|
| `students` | Account and profile: name, unique normalized email, password hash, college, degree, course, semester, interests, career goal, skill-level description, and `is_demo`. |
| `academic_subjects` | Student-owned subjects. `(student_id, name)` is unique. |
| `academic_records` | Assessment marks, maximum marks, term, and date; percentages are computed from marks and are not stored separately. Each record includes both student and subject foreign keys for direct ownership filtering. |
| `skills` | Student's technical or soft skill, self-assessed proficiency 1–5, and assessment timestamps. `(student_id, name, category)` is unique. |
| `career_roles` | Shared seeded templates (`owner_student_id` null) or a student's private editable role. Templates are read-only; create a private role to customize requirements. |
| `role_skill_requirements` | Skill name and target proficiency 1–5 for a role. Requirements are editable on private roles. Benchmarks are labelled as prototype references. |
| `projects` | Student-owned title, description, technologies, category, status (`planned`, `in_progress`, `completed`), skills demonstrated, legacy project URL, GitHub/live URLs, and start/completion dates. |
| `certifications` | Student-owned title, issuer, category, credential ID, credential URL, and issue/expiry dates. `verification_status` defaults to `self_reported`; no independent verification is claimed. |
| `recommendation_plans` | Student-owned structured JSON content, optional target role, and `source` (`manual`, `demo`, or `gemini`). Gemini plans include a validated overview, weekly objectives, project suggestions, learning resources, milestones, final readiness guidance, and actionable recommendations. |
| `roadmap_tasks` | Student-owned tasks attached to a recommendation plan, with category, priority, due date, completion flag, and order. Gemini roadmap generation creates a task for each weekly learning objective. |
| `progress_records` | Append-only history for skill assessments and roadmap task completion/reopening. Optional skill/task foreign keys are set null if the referenced row is removed. |
| `learning_goals` | Student-owned goals with category, optional numeric target, current value, unit, due date, completion state, and timestamps. |
| `interview_practice_sessions` | Student-owned target role, interview type and difficulty, question/answer JSON, optional feedback JSON, and timestamps. Evaluations are stored per question in feedback JSON alongside rubric scores and suggested sample answers. |
| `revoked_tokens` | JWT identifier (`jti`), owning student, expiry, and revocation time. Logout revokes the current token; expired revocation rows are removed at startup. |

All entities have primary keys and UTC timestamp fields (`created_at` / `updated_at`, or `recorded_at` for progress history). Foreign-key enforcement is enabled for each SQLite connection. Parent deletion cascades through owned records where appropriate.

## Dashboard calculation notes

The readiness score is computed from persisted data, with default weights (academic 25%, skill alignment 35%, projects/certifications 20%, interview practice 10%, learning progress 10%). The weights can be changed with the matching `READINESS_WEIGHT_*` variables in `.env`. Each score component includes its method and whether it is included. Missing components are excluded from the weighted denominator and listed in the response rather than treated as zero. Components use actual student data: weighted academic marks, assessed role-skill ratios, project/certification counts, answered-question ratios, and completed-task ratios. The result is labelled an indicative prototype score, not an employability prediction.

## Ownership and demo-data rules

- Protected routes derive the student ID from a signed JWT; clients cannot submit a `student_id` to claim ownership.
- Reads, updates, and deletes for student-owned records filter by the authenticated student. A record owned by another student is returned as not found.
- Shared role templates are visible to authenticated students and cannot be edited. Student-created roles and their requirements are private.
- Logout adds the JWT identifier to the revocation table, so a logged-out token is rejected before its expiry.

- Startup seeds one fictional `Maya Demo` account and sample records only when missing. The profile is marked `is_demo=true`; dashboard responses include `is_demo_data`.
- Demo-account seeding is repeatable and uses `DEMO_STUDENT_EMAIL` and `DEMO_STUDENT_PASSWORD` from `backend/.env`. Keep the configured values private; the example environment file contains placeholders only.

## Current initialization behavior

FastAPI startup creates missing tables, applies idempotent SQLite `ALTER TABLE ... ADD COLUMN` additions for project, certification, and interview fields, then runs the idempotent isolated demo seed. Existing rows are retained; old credentials default to `self_reported`, old projects to `planned`, and old interview sessions to technical/intermediate. `learning_goals` is a new table. The migration code is in `backend/app/db/migrations.py`.

## Fresh-student and demo-account behavior

Registration creates a student with empty personal academic, skill, project, certification, roadmap, interview, and learning-goal collections. Startup sample records belong only to the separate `is_demo=true` demo account. Dashboard/readiness values for a new account remain missing or zero according to their data type; they are not copied from the demo account.
