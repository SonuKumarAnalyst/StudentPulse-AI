"""Phase 6 owned CRUD, migration, interview, progress, and student-first tests."""

from datetime import date

from app.models.entities import InterviewPracticeSession
from app.schemas.entities import InterviewAnswerEvaluation
from app.db.migrations import upgrade_sqlite_schema
from app.db.session import build_engine
from conftest import register


def test_fresh_registration_has_empty_personal_records_and_no_demo_metrics(client):
    student, headers = register(client, "phase6.fresh@example.com")
    assert student["is_demo"] is False
    for path in (
        "/api/v1/academics/subjects", "/api/v1/skills", "/api/v1/projects",
        "/api/v1/certifications", "/api/v1/roadmaps", "/api/v1/interviews/sessions",
        "/api/v1/progress/goals",
    ):
        assert client.get(path, headers=headers).json() == []
    dashboard = client.get("/api/v1/dashboard/summary", headers=headers).json()
    assert dashboard["is_demo_data"] is False
    assert dashboard["academic_average_percentage"] is None
    assert dashboard["skills_assessed"] == 0
    assert dashboard["projects_count"] == 0 and dashboard["certifications_count"] == 0
    assert dashboard["readiness_score"]["score"] is None
    assert dashboard["latest_improvement_plan"] is None


def test_project_crud_validation_and_ownership(client):
    _, owner = register(client, "phase6.project-owner@example.com")
    _, other = register(client, "phase6.project-other@example.com")
    response = client.post("/api/v1/projects", headers=owner, json={
        "title": "Portfolio App", "description": "Personal learning work", "technologies": ["React"],
        "category": "Web application", "github_url": "https://github.com/example/portfolio",
        "live_demo_url": "https://example.github.io/portfolio", "start_date": "2026-02-02",
        "completion_date": "2026-03-02", "status": "completed", "skills_demonstrated": ["React"],
    })
    assert response.status_code == 201, response.text
    project = response.json()
    assert project["status"] == "completed" and project["github_url"].startswith("https://")
    assert client.get(f"/api/v1/projects/{project['id']}", headers=other).status_code == 404
    assert client.patch(f"/api/v1/projects/{project['id']}", headers=other, json={"status": "planned"}).status_code == 404
    invalid = client.post("/api/v1/projects", headers=owner, json={
        "title": "Bad dates", "start_date": "2026-04-01", "completion_date": "2026-03-01",
    })
    assert invalid.status_code == 422
    invalid_url = client.post("/api/v1/projects", headers=owner, json={"title": "Bad URL", "github_url": "javascript:alert(1)"})
    assert invalid_url.status_code == 422
    updated = client.patch(f"/api/v1/projects/{project['id']}", headers=owner, json={"status": "in_progress"})
    assert updated.status_code == 200 and updated.json()["status"] == "in_progress"
    assert client.delete(f"/api/v1/projects/{project['id']}", headers=owner).status_code == 204


def test_certification_crud_validates_dates_and_stays_self_reported(client):
    _, headers = register(client, "phase6.cert@example.com")
    invalid = client.post("/api/v1/certifications", headers=headers, json={
        "title": "Cloud Fundamentals", "issued_on": "2026-07-01", "expires_on": "2026-06-01",
    })
    assert invalid.status_code == 422
    created = client.post("/api/v1/certifications", headers=headers, json={
        "title": "Cloud Fundamentals", "issuer": "Example Academy", "category": "Cloud",
        "credential_id": "DEMO-123", "credential_url": "https://example.org/verify/123",
        "issued_on": "2026-01-01",
    })
    assert created.status_code == 201, created.text
    item = created.json()
    assert item["verification_status"] == "self_reported"
    assert client.get(f"/api/v1/certifications/{item['id']}", headers=headers).status_code == 200
    assert client.patch(f"/api/v1/certifications/{item['id']}", headers=headers, json={"expires_on": "2025-01-01"}).status_code == 422
    assert client.delete(f"/api/v1/certifications/{item['id']}", headers=headers).status_code == 204


def test_interview_answer_evaluation_persistence_summary_and_ownership(client, monkeypatch):
    _, owner = register(client, "phase6.interview-owner@example.com")
    _, other = register(client, "phase6.interview-other@example.com")
    role = next(row for row in client.get("/api/v1/career-roles", headers=owner).json() if row["name"] == "Python Developer")
    session = client.post("/api/v1/interviews/sessions", headers=owner, json={
        "target_role": role["name"], "career_role_id": role["id"], "questions": ["Explain a Python dictionary."],
    }).json()
    evaluation = InterviewAnswerEvaluation(
        score=8, correctness="correct", technical_accuracy="Correctly explained key-value lookups.",
        explanation_of_mistakes=[], missing_concepts=["Hashing"],
        suggested_improvements=["Explain average lookup complexity."],
        improved_sample_answer="A dictionary maps unique keys to values and commonly provides average constant-time lookup.",
        relevant_skills=["Python"], overall_feedback="Clear and mostly complete explanation.",
    )

    async def fake_evaluation(**_kwargs):
        return evaluation

    monkeypatch.setattr("app.api.routes.interviews.evaluate_interview_answer", fake_evaluation)
    response = client.post(f"/api/v1/interviews/sessions/{session['id']}/answers/evaluate", headers=owner, json={
        "question_index": 0, "answer": "A dictionary stores key and value pairs and lets me find a value by key.",
    })
    assert response.status_code == 200, response.text
    assert response.json()["evaluation"]["score"] == 8
    assert client.get(f"/api/v1/interviews/sessions/{session['id']}", headers=other).status_code == 404
    summary = client.get(f"/api/v1/interviews/sessions/{session['id']}/summary", headers=owner).json()
    assert summary["average_score"] == 8 and summary["answered_questions"] == 1
    assert summary["strong_answers"] == [0] and "Hashing" in summary["skills_to_improve"]
    saved = client.get(f"/api/v1/interviews/sessions/{session['id']}", headers=owner).json()
    assert saved["answers"][0]["answer"].startswith("A dictionary")
    assert saved["feedback"]["evaluations"][0]["evaluation"]["score"] == 8
    invalid = client.post(f"/api/v1/interviews/sessions/{session['id']}/answers/evaluate", headers=owner, json={"question_index": 5, "answer": "Some answer"})
    assert invalid.status_code == 422


def test_dynamic_follow_up_persists_and_preserves_stable_indexes(client, monkeypatch):
    _, owner = register(client, "phase7.follow-up@example.com")
    role = next(row for row in client.get("/api/v1/career-roles", headers=owner).json() if row["name"] == "Python Developer")
    response = client.post("/api/v1/interviews/sessions", headers=owner, json={
        "target_role": role["name"], "career_role_id": role["id"], "questions": ["Explain Python dictionaries."],
        "interview_type": "mixed", "difficulty": "intermediate", "duration_minutes": 20, "answer_mode": "both",
    })
    assert response.status_code == 201
    session = response.json()

    from app.schemas.entities import InterviewFollowUp

    async def fake_follow_up(**kwargs):
        return InterviewFollowUp(
            question="How would you handle duplicate keys in a Python dictionary?",
            category="technical", difficulty="intermediate", related_skill="Python",
            based_on_question_index=0,
        )

    monkeypatch.setattr("app.api.routes.interviews.generate_interview_follow_up", fake_follow_up)
    response = client.post(
        f"/api/v1/interviews/sessions/{session['id']}/follow-up",
        headers=owner,
        json={"question_index": 0, "answer": "Dictionaries store key-value pairs."},
    )
    assert response.status_code == 200, response.text
    follow_up_index = response.json()["question_index"]
    assert follow_up_index == len(session["questions"])
    reopened = client.get(f"/api/v1/interviews/sessions/{session['id']}", headers=owner).json()
    assert reopened["questions"][follow_up_index].startswith("How would")
    assert reopened["answers"][0]["question_index"] == 0


def test_in_person_session_configuration_is_persisted(client):
    _, owner = register(client, "phase8.in-person@example.com")
    role = next(row for row in client.get("/api/v1/career-roles", headers=owner).json() if row["name"] == "Python Developer")
    session = client.post("/api/v1/interviews/sessions", headers=owner, json={
        "target_role": role["name"],
        "career_role_id": role["id"],
        "questions": ["Explain Python dictionaries."],
        "interview_type": "technical",
        "difficulty": "intermediate",
        "duration_minutes": 20,
        "answer_mode": "both",
        "interview_mode": "in_person",
        "focus_area": "Python",
    })
    assert session.status_code == 201, session.text
    reopened = client.get(f"/api/v1/interviews/sessions/{session.json()['id']}", headers=owner).json()
    assert reopened["feedback"]["configuration"] == {
        "duration_minutes": 20,
        "answer_mode": "both",
        "interview_mode": "in_person",
        "focus_area": "Python",
    }


def test_evaluation_failure_preserves_saved_answer(client, monkeypatch):
    _, owner = register(client, "phase7.eval-failure@example.com")
    role = next(row for row in client.get("/api/v1/career-roles", headers=owner).json() if row["name"] == "Python Developer")
    session = client.post("/api/v1/interviews/sessions", headers=owner, json={
        "target_role": role["name"], "career_role_id": role["id"], "questions": ["Explain Python dictionaries."],
    }).json()

    async def fake_failure(**_kwargs):
        from app.services.gemini import GeminiServiceError
        raise GeminiServiceError(503, "Gemini is temporarily unavailable.")

    monkeypatch.setattr("app.api.routes.interviews.evaluate_interview_answer", fake_failure)
    response = client.post(
        f"/api/v1/interviews/sessions/{session['id']}/answers/evaluate",
        headers=owner,
        json={"question_index": 0, "answer": "A dictionary maps keys to values."},
    )
    assert response.status_code == 503
    reopened = client.get(f"/api/v1/interviews/sessions/{session['id']}", headers=owner).json()
    assert reopened["answers"][0]["answer"] == "A dictionary maps keys to values."


def test_learning_goals_crud_and_ownership(client):
    _, owner = register(client, "phase6.goal-owner@example.com")
    _, other = register(client, "phase6.goal-other@example.com")
    created = client.post("/api/v1/progress/goals", headers=owner, json={
        "title": "Practice SQL", "category": "skill", "target_value": 5, "unit": "sessions",
        "due_date": date.today().isoformat(),
    })
    assert created.status_code == 201, created.text
    goal = created.json()
    updated = client.patch(f"/api/v1/progress/goals/{goal['id']}", headers=owner, json={"current_value": 5})
    assert updated.status_code == 200 and updated.json()["is_completed"] is True
    assert client.patch(f"/api/v1/progress/goals/{goal['id']}", headers=other, json={"is_completed": False}).status_code == 404
    assert client.delete(f"/api/v1/progress/goals/{goal['id']}", headers=owner).status_code == 204


def test_existing_sqlite_schema_migration_is_idempotent_and_preserves_rows(tmp_path):
    engine = build_engine(f"sqlite:///{(tmp_path / 'old-studentpulse.db').as_posix()}")
    with engine.begin() as connection:
        connection.exec_driver_sql("CREATE TABLE projects (id INTEGER PRIMARY KEY, student_id INTEGER, title VARCHAR(180), description TEXT, technologies JSON, project_url VARCHAR(500), created_at DATETIME, updated_at DATETIME)")
        connection.exec_driver_sql("INSERT INTO projects (id, student_id, title, technologies) VALUES (1, 7, 'Existing project', '[]')")
        connection.exec_driver_sql("CREATE TABLE certifications (id INTEGER PRIMARY KEY, student_id INTEGER, title VARCHAR(180), issuer VARCHAR(160), credential_url VARCHAR(500), issued_on DATE, expires_on DATE)")
        connection.exec_driver_sql("CREATE TABLE interview_practice_sessions (id INTEGER PRIMARY KEY, student_id INTEGER, target_role VARCHAR(140), questions JSON, answers JSON, feedback JSON)")
    upgrade_sqlite_schema(engine)
    upgrade_sqlite_schema(engine)
    with engine.connect() as connection:
        row = connection.exec_driver_sql("SELECT title, status, category FROM projects WHERE id = 1").one()
        assert row == ("Existing project", "planned", "General")
        session_columns = {row[1] for row in connection.exec_driver_sql("PRAGMA table_info(interview_practice_sessions)")}
        assert {"interview_type", "difficulty"}.issubset(session_columns)
    engine.dispose()


def test_student_export_only_contains_current_student_data(client):
    _, first = register(client, "phase6.export-one@example.com")
    _, second = register(client, "phase6.export-two@example.com")
    client.post("/api/v1/projects", headers=first, json={"title": "My own project"})
    exported = client.get("/api/v1/profile/export", headers=first)
    assert exported.status_code == 200
    assert [row["title"] for row in exported.json()["projects"]] == ["My own project"]
    assert client.get("/api/v1/profile/export", headers=second).json()["projects"] == []
    assert "password_hash" not in str(exported.json())
