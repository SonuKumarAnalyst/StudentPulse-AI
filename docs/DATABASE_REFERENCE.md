# Database reference

Source of truth is [models/entities.py](../backend/app/models/entities.py), with declarative Base/UTC helper in [base.py](../backend/app/models/base.py). Fourteen mapped tables are listed below. Integer `id` is the primary key of every table. Field types are SQLAlchemy types, `?` denotes nullable, and defaults shown are ORM defaults unless specified. All tables except progress_records and revoked_tokens have required created_at and updated_at DateTime(timezone=True) fields (utc_now default, updated_at on update).

## Fields, keys and constraints

| Model / table | Fields besides id and shared timestamps | Constraints and indexes |
|---|---|---|
| Student / students | full_name String(120); email String(255); password_hash String(255); college String(180)?; degree String(120)?; course String(120)?; semester Integer?; technical_interests JSON list default []; career_goal String(160)?; current_skill_level String(80)?; is_demo Boolean false | unique/indexed email; semester null or 1–20 |
| AcademicSubject / academic_subjects | student_id FK; name String(140); code String(40)? | indexed student_id; unique(student_id,name) |
| AcademicRecord / academic_records | student_id FK; subject_id FK; assessment_name String(120); marks_obtained Float; maximum_marks Float; assessment_date Date?; term String(80)? | indexed student_id and subject_id; check maximum_marks > 0 and 0 ≤ obtained ≤ maximum; property percentage computed on read |
| Skill / skills | student_id FK; name String(120); category String(20); proficiency Integer; assessed_at DateTime UTC | indexed student_id; unique(student_id,name,category); category technical/soft; proficiency 1–5 |
| CareerRole / career_roles | owner_student_id FK?; name String(140); description Text?; benchmark_note String(240) default prototype note; is_template Boolean false | indexes on owner_student_id and name; no unique role-name constraint |
| RoleSkillRequirement / role_skill_requirements | role_id FK; skill_name String(120); required_proficiency Integer | indexed role_id; unique(role_id,skill_name); proficiency 1–5 |
| Project / projects | student_id FK; title String(180); description Text?; technologies JSON list []; category String(80) General; project_url String(500)?; github_url String(500)?; live_demo_url String(500)?; start_date Date?; completion_date Date?; status String(20) planned; skills_demonstrated JSON list [] | indexed student_id and status in ORM; status and date order validated by API schemas/route |
| Certification / certifications | student_id FK; title String(180); issuer String(160)?; category String(80) General; credential_id String(160)?; credential_url String(500)?; issued_on Date?; expires_on Date?; verification_status String(30) self_reported | indexed student_id; DB check expiry ≥ issue when both nonnull |
| RecommendationPlan / recommendation_plans | student_id FK; target_role_id FK?; title String(180); content JSON dict {}; source String(20) manual | indexed student_id; source check manual/demo/gemini |
| RoadmapTask / roadmap_tasks | student_id FK; plan_id FK; title String(180); description Text?; category String(60) learning; priority String(20) medium; due_date Date?; is_completed Boolean false; sort_order Integer 0 | indexed student_id and plan_id; priority check low/medium/high |
| ProgressRecord / progress_records | student_id FK; skill_id FK?; roadmap_task_id FK?; record_type String(40); previous_value Float?; current_value Float?; details JSON dict {}; recorded_at DateTime UTC | indexes student_id, skill_id, roadmap_task_id; history append-only through application API |
| LearningGoal / learning_goals | student_id FK; title String(180); description Text?; category String(60) learning; target_value Float?; current_value Float 0; unit String(40) tasks; due_date Date?; is_completed Boolean false | indexed student_id; target_value null or positive; API checks progress bounds |
| InterviewPracticeSession / interview_practice_sessions | student_id FK; career_role_id FK?; target_role String(140); interview_type String(20) technical; difficulty String(20) intermediate; questions JSON list []; answers JSON list []; feedback JSON dict? | indexed student_id; type, difficulty and indexes into questions validated by API |
| RevokedToken / revoked_tokens | student_id FK; token_jti String(64); expires_at DateTime; revoked_at DateTime UTC | indexed student_id; token_jti unique/indexed |

All fields without ? are nonnullable. ORM String limits should still be enforced at the API boundary because SQLite does not enforce VARCHAR lengths by itself.

## Relationships

```mermaid
erDiagram
    STUDENT ||--o{ ACADEMIC_SUBJECT : owns
    STUDENT ||--o{ ACADEMIC_RECORD : owns
    ACADEMIC_SUBJECT ||--o{ ACADEMIC_RECORD : contains
    STUDENT ||--o{ SKILL : assesses
    STUDENT o|--o{ CAREER_ROLE : owns
    CAREER_ROLE ||--o{ ROLE_SKILL_REQUIREMENT : defines
    STUDENT ||--o{ PROJECT : owns
    STUDENT ||--o{ CERTIFICATION : owns
    STUDENT ||--o{ RECOMMENDATION_PLAN : owns
    CAREER_ROLE o|--o{ RECOMMENDATION_PLAN : targets
    RECOMMENDATION_PLAN ||--o{ ROADMAP_TASK : contains
    STUDENT ||--o{ ROADMAP_TASK : tracks
    STUDENT ||--o{ PROGRESS_RECORD : owns
    SKILL o|--o{ PROGRESS_RECORD : references
    ROADMAP_TASK o|--o{ PROGRESS_RECORD : references
    STUDENT ||--o{ LEARNING_GOAL : owns
    STUDENT ||--o{ INTERVIEW_PRACTICE_SESSION : owns
    CAREER_ROLE o|--o{ INTERVIEW_PRACTICE_SESSION : targets
    STUDENT ||--o{ REVOKED_TOKEN : owns
```

- All student_id references target students.id with DB ON DELETE CASCADE. CareerRole.owner_student_id also uses ON DELETE CASCADE and can be null for templates. Most Student relationships use all, delete-orphan ORM cascade; Student.career_roles is an exception and uses the default relationship cascade.
- AcademicRecord.subject_id → academic_subjects.id CASCADE. AcademicSubject.records has ORM delete-orphan. RoleSkillRequirement.role_id → career_roles.id CASCADE and CareerRole.requirements has delete-orphan.
- RecommendationPlan.target_role_id and InterviewPracticeSession.career_role_id → career_roles.id SET NULL. RoadmapTask.plan_id → recommendation_plans.id CASCADE, with plan.tasks delete-orphan.
- ProgressRecord.skill_id and roadmap_task_id → skills.id and roadmap_tasks.id SET NULL. History can survive deletion of the referenced item.
- Each direct-owned route uses both entity PK and current student ID. Parent-specific routes also check parent ownership and IDs. Role requirements use parent role ownership. Composite FK constraints tying student_id to parent owner are absent, so these checks are essential.
- The student career goal is a name string; role selection resolves by case-insensitive name on accessible roles. It is not a foreign key. Skill gap comparison uses names rather than joining Skill IDs.

## JSON data

Plan content conforms to PlanContent (priority skills, weekly goals/objectives, suggested projects, resources, milestones, overview, actionable recommendations). Sources manual/demo/gemini distinguish how it was created. Tasks are separate rows so progress can change independently.

Interview questions are strings in order. Answers are objects with question_index and answer. Feedback may be null for old sessions and now contains evaluations (question_index plus evaluation), question_metadata (category, difficulty, related_skill, source), follow_ups (question_index, based_on_question_index, follow_up), and configuration (duration_minutes, answer_mode, interview_mode, focus_area). The array index remains stable when follow-ups are appended. Camera/audio are not stored. Progress details contain descriptive metadata such as skill assessment source or roadmap task title.

## Lifecycle and migrations

The SQLite upgrade also creates the project status index if absent. Demo seeding leaves a matching personal account untouched and preserves previously created demo accounts when the configured address changes.

`db/session.py` constructs a SQLAlchemy engine using DATABASE_URL (default backend/studentpulse.db); enables SQLite PRAGMA foreign_keys=ON on each connection, check_same_thread=False and creates request-scoped sessions with autoflush/autocommit false and expire_on_commit false. Route handlers commit writes and refresh rows as needed; closing a session discards uncommitted changes.

`db/initialize.py` imports mappings and calls Base.metadata.create_all, then `upgrade_sqlite_schema`. Missing tables are created, including LearningGoal and RevokedToken. The migration routine inspects existing SQLite table/column names and performs only missing ADD COLUMN statements.

| Table | Additions for older schema |
|---|---|
| projects | category (General), github_url, live_demo_url, start_date, completion_date, status (planned), skills_demonstrated (JSON []) |
| certifications | category (General), credential_id, verification_status (self_reported) |
| interview_practice_sessions | interview_type (technical), difficulty (intermediate) |

Non-null additions include SQL defaults. This is idempotent but does not update old constraints/indexes or backfill complex changes. No Alembic migration history/version table exists. New columns typically need both ORM declaration and an additive upgrade path. The status index declared by the ORM is created on new project tables; the ADD COLUMN helper does not explicitly create that index for an already-existing projects table.

Startup deletes expired revoked-token records and seeds shared templates for Python Developer, Data Analyst and Frontend Developer. It seeds a fictional demo student and sample records only if a matching account is absent. Its configured demo-identity handling has caveats documented in [known issues](KNOWN_ISSUES.md). Do not initialize/reset production/local student data for test purposes.

The current schema documentation was derived from ORM and migration source, not from inspecting private rows or the existing SQLite file. The database tests create temporary files for foreign keys, persistence, migration and seed validation. For historical summary see [database-schema.md](database-schema.md).
