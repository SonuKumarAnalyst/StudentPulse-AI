# API reference

API base is `http://127.0.0.1:8000/api/v1` in local development (frontend default uses localhost). The current source declares 73 application route operations across 12 routers, plus `GET /api/health`. FastAPI exposes Swagger at `/docs` and OpenAPI at `/openapi.json`.

All endpoints below require `Authorization: Bearer <access_token>` except health, register and login. JSON request body and response schema names refer to `backend/app/schemas/entities.py`. A dash represents no body. List[X] means an array of X. Creates return 201 where shown; all other successful responses are 200 except 204 deletes/logout. Path IDs are integer and query parameters are shown inline.

## Account, profile and dashboard

| Method/path | Request | Response | Status/auth |
|---|---|---|---|
| GET /api/health (outside prefix) | — | status, application | 200 public |
| POST /auth/register | StudentCreate | TokenOut | 201 public |
| POST /auth/login | LoginRequest | TokenOut | 200 public |
| POST /auth/logout | — | — | 204 |
| GET /auth/me | — | StudentOut | 200 |
| GET /profile/me | — | StudentOut | 200 |
| PATCH /profile/me | StudentProfileUpdate | StudentOut | 200 |
| GET /profile/export | — | Export object (below) | 200 |
| GET /dashboard/summary | — | Dashboard object (below) | 200 |

## Academics, skills and roles

| Method/path | Request | Response |
|---|---|---|
| GET /academics/subjects | — | List[SubjectOut] |
| POST /academics/subjects | SubjectCreate | SubjectOut (201) |
| GET /academics/subjects/{subject_id} | — | SubjectOut |
| PATCH /academics/subjects/{subject_id} | SubjectUpdate | SubjectOut |
| DELETE /academics/subjects/{subject_id} | — | 204 |
| GET /academics/subjects/{subject_id}/records | — | List[AcademicRecordOut] |
| POST /academics/subjects/{subject_id}/records | AcademicRecordCreate | AcademicRecordOut (201) |
| PATCH /academics/subjects/{subject_id}/records/{record_id} | AcademicRecordUpdate | AcademicRecordOut |
| DELETE /academics/subjects/{subject_id}/records/{record_id} | — | 204 |
| GET /academics/summary | — | Academic summary object |
| GET /skills | — | List[SkillOut] |
| POST /skills | SkillCreate | SkillOut (201) |
| GET /skills/{skill_id} | — | SkillOut |
| PATCH /skills/{skill_id} | SkillUpdate | SkillOut |
| DELETE /skills/{skill_id} | — | 204 |
| GET /skill-gaps?role_id={id} | — | Gap analysis object |
| GET /career-roles | — | List[CareerRoleOut] |
| POST /career-roles | CareerRoleCreate | CareerRoleOut (201) |
| GET /career-roles/{role_id} | — | CareerRoleOut |
| PATCH /career-roles/{role_id} | CareerRoleUpdate | CareerRoleOut |
| DELETE /career-roles/{role_id} | — | 204 |
| GET /career-roles/{role_id}/requirements | — | List[RoleRequirementOut] |
| POST /career-roles/{role_id}/requirements | RoleRequirementInput | RoleRequirementOut (201) |
| PATCH /career-roles/requirements/{requirement_id} | RoleRequirementInput | RoleRequirementOut |
| DELETE /career-roles/requirements/{requirement_id} | — | 204 |

Academic marks are nonnegative with positive maximum and obtained ≤ maximum, including merged patch values. Skill and role requirement levels are 1–5. Role templates are read-only. Requirements are replaced using both name and proficiency on PATCH. Gap rows include unassessed requirements with null current level/gap.

## Portfolio

| Method/path | Request | Response |
|---|---|---|
| GET /projects | — | List[ProjectOut] |
| POST /projects | ProjectCreate | ProjectOut (201) |
| GET /projects/{project_id} | — | ProjectOut |
| PATCH /projects/{project_id} | ProjectUpdate | ProjectOut |
| DELETE /projects/{project_id} | — | 204 |
| GET /certifications | — | List[CertificationOut] |
| POST /certifications | CertificationCreate | CertificationOut (201) |
| GET /certifications/{certification_id} | — | CertificationOut |
| PATCH /certifications/{certification_id} | CertificationUpdate | CertificationOut |
| DELETE /certifications/{certification_id} | — | 204 |

Project statuses are planned, in_progress and completed. HTTP(S) URLs and date order are validated; certification verification status is self_reported.

## AI and roadmaps

| Method/path | Request | Response |
|---|---|---|
| POST /ai/analyze | — | AIAnalysisOut |
| GET /ai/recommendations?plan_id={id} (optional) | — | AIRecommendationsOut |
| POST /roadmaps/generate | — | RecommendationPlanOut (201) |
| POST /roadmaps/generate-demo | — | RecommendationPlanOut (201) |
| GET /roadmaps | — | List[RecommendationPlanOut] |
| POST /roadmaps | RecommendationPlanCreate | RecommendationPlanOut (201) |
| GET /roadmaps/tasks | — | List[RoadmapTaskOut] |
| GET /roadmaps/{plan_id} | — | RecommendationPlanOut |
| PATCH /roadmaps/{plan_id} | RecommendationPlanUpdate | RecommendationPlanOut |
| DELETE /roadmaps/{plan_id} | — | 204 |
| GET /roadmaps/{plan_id}/tasks | — | List[RoadmapTaskOut] |
| POST /roadmaps/{plan_id}/tasks | RoadmapTaskCreate | RoadmapTaskOut (201) |
| GET /roadmaps/{plan_id}/tasks/{task_id} | — | RoadmapTaskOut |
| PATCH /roadmaps/{plan_id}/tasks/{task_id} | RoadmapTaskUpdate | RoadmapTaskOut |
| DELETE /roadmaps/{plan_id}/tasks/{task_id} | — | 204 |

Generated plans require a saved goal matching an accessible role. Manual creates force source manual. PlanContent is validated nested JSON. Tasks carry plan ID and owner; changing completion writes progress history. The recommendations endpoint defaults to the latest Gemini plan, accepts an explicit owned demo plan, and returns an empty list for manual plans.

## Interviews and progress

| Method/path | Request | Response |
|---|---|---|
| POST /interviews/questions | InterviewQuestionRequest | InterviewQuestionGenerationOut (201) |
| GET /interviews/sessions | — | List[InterviewSessionOut] |
| POST /interviews/sessions | InterviewSessionCreate | InterviewSessionOut (201) |
| GET /interviews/sessions/{session_id} | — | InterviewSessionOut |
| DELETE /interviews/sessions/{session_id} | — | 204 |
| POST /interviews/sessions/{session_id}/answers | InterviewAnswerInput | InterviewSessionOut |
| POST /interviews/sessions/{session_id}/answers/evaluate | InterviewAnswerInput | InterviewEvaluationOut |
| POST /interviews/sessions/{session_id}/follow-up | InterviewFollowUpRequest | InterviewFollowUpOut |
| GET /interviews/sessions/{session_id}/summary | — | InterviewSessionSummary |
| GET /progress | — | List[ProgressRecordOut] |
| GET /progress/summary | — | Progress summary object |
| GET /progress/goals | — | List[LearningGoalOut] |
| POST /progress/goals | LearningGoalCreate | LearningGoalOut (201) |
| PATCH /progress/goals/{goal_id} | LearningGoalUpdate | LearningGoalOut |
| DELETE /progress/goals/{goal_id} | — | 204 |

Interview requests use role ID (or saved goal for question generation), technical/behavioral/mixed type, beginner/intermediate/advanced difficulty, optional focus (up to 120 characters), duration 10/20/30, interview_mode text/voice/in_person and answer_mode text/voice/both. Generated question_count is 1–15, default 5. Manual session creation accepts target_role and up to 50 question strings. Answers/follow-ups use zero-based question_index and answer text (1–10,000 characters). Evaluation stores scores 0–10, correctness, mistakes, missing concepts, improvements, sample answer, skills, feedback and behavioral rubric when applicable. Session summary counts questions/answers/evaluations and identifies strong scores ≥7 and weak scores <5.

## Schema guide

| Schema family | Request fields and output relationship |
|---|---|
| StudentCreate / LoginRequest / StudentProfileUpdate | Register requires full_name, email and password (10–128 chars); optional education/profile fields. Login takes email/password. Profile PATCH accepts profile fields including email; StudentOut exposes safe account fields and timestamps, never password_hash. TokenOut includes access_token, token_type and student. |
| SubjectCreate/Update | name, optional code; SubjectOut includes student_id and timestamps. |
| AcademicRecordCreate/Update | assessment_name, marks_obtained, maximum_marks, assessment_date, term; output adds subject/student IDs, timestamps, percentage. |
| SkillCreate/Update | name, category technical/soft, proficiency; SkillOut includes assessed_at and timestamps. |
| CareerRoleCreate/Update | name, description, benchmark_note; create also requirements. CareerRoleOut includes owner_student_id, is_template and requirements. RoleRequirementInput has skill_name, required_proficiency; RoleRequirementOut includes role_id and timestamps. |
| ProjectCreate/Update | title, description, technologies, category, project_url/github_url/live_demo_url, start_date/completion_date, status, skills_demonstrated. ProjectOut adds IDs/timestamps. |
| CertificationCreate/Update | title, issuer, category, credential_id, credential_url, issued_on, expires_on. CertificationOut adds verification_status and IDs/timestamps. |
| RecommendationPlanCreate/Update | title, target_role_id, content (PlanContent). Output adds source and IDs/timestamps. PlanContent contains priority_skills, weekly_goals, recommended_projects, learning_resources, milestones, overview, project_recommendations, final_readiness_recommendations, recommendations. |
| RoadmapTaskCreate/Update | title, description, category, priority, due_date, sort_order; update supports is_completed. Output adds task, owner, plan IDs, completion state and timestamps. |
| LearningGoalCreate/Update | title, description, category (academic/skill/project/career/learning), target_value, current_value, unit, due_date, is_completed. Output adds IDs/timestamps. Target >0, current ≥0 and cannot exceed target. |
| AIAnalysisOut | StudentAnalysisResponse plus data_basis, generated_at and source. |
| AIRecommendationsOut | plan_id, plan_title, source and validated recommendation list (title, explanation, reason, priority, suggested_action, evidence and related item/type). |
| InterviewQuestionGenerationOut | session_id, career_role, interview_type, difficulty and structured questions. Initial generation source is stored in question metadata in the session feedback JSON. |
| InterviewSessionOut | id/student_id/career_role_id, target_role, type, difficulty, questions, answers, feedback, timestamps. |
| InterviewEvaluationOut / InterviewFollowUpOut | Session/question index and evaluation or structured follow-up, Gemini source. |
| ProgressRecordOut | id/student_id, skill_id, roadmap_task_id, record_type, previous/current values, details, recorded_at. |

Input schemas specify exact lengths/defaults and literals. Updates use exclude_unset to apply supplied fields only and PatchModel rejects explicit null for designated non-null fields. Use Swagger or OpenAPI for machine-readable constraints.

Profile PATCH rejects changes to the login email with 403. Personal role creation and renaming reject duplicate accessible names with 409. Exports include personal career roles and progress records.

## Computed dictionary responses

- Academics summary: record_count, overall_average_percentage, subjects (subject_id, subject, record_count, percentage), weaker_subjects.
- Gap analysis: role_id, role_name, benchmark_note, assessed_requirements, unassessed_requirements, skill_alignment_percentage, gaps (skill/current_proficiency/required_proficiency/gap/missing_assessment).
- Dashboard summary: is_demo_data, readiness_score (score, components, weights, missing_components, methodology), academic_average_percentage, academic_performance, skills_assessed, skill_gap_overview, projects_count, project_status_counts, roadmap_progress, certifications_count, interview_performance, career goal, latest improvement plan and activity.
- Progress summary: roadmap_task_count, completed_task_count, pending_task_count, roadmap_completion_percentage, skill_progress/history, skills_improved, project_counts, certifications_earned, interview_summary/trend, academic_trend and recent_activity.
- Profile export: application, exported_at, profile and arrays academic_subjects, academic_records, skills, projects, certifications, roadmaps, roadmap_tasks, learning_goals and interview_sessions. Each uses its corresponding output schema.

## Errors

FastAPI validation returns 422 with detail entries. Missing/invalid/revoked credentials return 401. Cross-student records and missing resources return 404, direct template modifications 403, uniqueness/integrity conflicts 409. Gemini errors and limiter behavior are described in [architecture](ARCHITECTURE.md). Health checks process responsiveness.

## Interview studio

The interview studio provides setup, saved session history, text and voice rooms, an in-person room and reports. The overview uses saved answers and evaluations. A session is shown as answered when every saved question has an answer. Reports can be reopened without activating media.

Generated sessions accept `technical`, `behavioral`, `mixed`, `hr` and `custom` types. HR uses the behavioral rubric and custom uses mixed question generation. The optional `job_description` field accepts up to 2,000 characters and is included in the provider context and saved configuration. The focus field accepts up to 120 characters. Question count is 1 to 15; duration remains an estimate of 10, 20 or 30 minutes.

Follow-ups are requested explicitly. When a saved evaluation exists, the next question moves one difficulty level up for scores of at least 8 or down for scores of at most 4, within the supported levels. The question metadata records its difficulty for later evaluation. Existing follow-ups for the same question are reused.

The in-person room requests camera access when the student enables it. The in-person host is a locally rendered robot character with browser speech and animated status indicators. StudentPulse does not record raw media. Speech recognition availability and processing depend on the browser. Pause and finish save pending text answers to the existing session. The timer is a local estimate and is not a server deadline.



### Virtual interviewer conversation

The in-person room renders Pulse as an articulated SVG character. Browser speech boundary events drive approximate mouth shapes, with a timing estimate when boundaries are unavailable. Browser voices and boundary support vary. Speech recognition can be started manually or opted into after each spoken question. Browser speech services may process audio according to browser settings.

Submit and continue evaluates the answer through the existing endpoint. The next turn uses saved feedback and may request up to two follow-ups per session, limited by the original question count. Follow-ups use the existing Gemini endpoint and its difficulty adjustment. If a follow-up fails, the room continues to the next planned question. The room opens the saved report when practice ends. Video remains a local preview.
