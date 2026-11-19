"""Phase 2 API, validation, persistence, and authorization checks."""

from conftest import register


def bearer_token(client, headers):
    return {"Authorization": headers["Authorization"]}


def test_authentication_and_health(client):
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json() == {"status": "ok", "application": "StudentPulse AI"}

    student, headers = register(client, "alex.one@example.com")
    assert student["email"] == "alex.one@example.com"
    assert "password_hash" not in student
    assert client.get("/api/v1/profile/me", headers=headers).status_code == 200
    assert client.patch("/api/v1/profile/me", headers=headers, json={"email": None}).status_code == 422
    assert client.post("/api/v1/auth/register", json={
        "full_name": "Another Name", "email": "alex.one@example.com", "password": "SecurePassword123!",
    }).status_code == 409
    assert client.post("/api/v1/auth/login", json={
        "email": "alex.one@example.com", "password": "wrong-password",
    }).status_code == 401
    login = client.post("/api/v1/auth/login", json={
        "email": "alex.one@example.com", "password": "SecurePassword123!",
    })
    assert login.status_code == 200
    assert login.json()["access_token"]
    assert client.get("/api/v1/profile/me").status_code == 401
    logout_token = login.json()["access_token"]
    logout_headers = {"Authorization": f"Bearer {logout_token}"}
    assert client.post("/api/v1/auth/logout", headers=logout_headers).status_code == 204
    assert client.get("/api/v1/profile/me", headers=logout_headers).status_code == 401


def test_academic_crud_persistence_validation_and_student_isolation(client):
    _, first_headers = register(client, "student.first@example.com")
    _, second_headers = register(client, "student.second@example.com")
    subject_response = client.post("/api/v1/academics/subjects", headers=first_headers, json={"name": "Discrete Mathematics"})
    assert subject_response.status_code == 201
    subject_id = subject_response.json()["id"]

    record_response = client.post(f"/api/v1/academics/subjects/{subject_id}/records", headers=first_headers, json={
        "assessment_name": "Midterm", "marks_obtained": 72, "maximum_marks": 80,
    })
    assert record_response.status_code == 201
    record = record_response.json()
    assert record["percentage"] == 90.0

    # A subsequent request uses a new session and still sees the committed record.
    persisted = client.get(f"/api/v1/academics/subjects/{subject_id}/records", headers=first_headers)
    assert persisted.status_code == 200 and len(persisted.json()) == 1
    assert client.get(f"/api/v1/academics/subjects/{subject_id}", headers=second_headers).status_code == 404
    assert client.get("/api/v1/academics/subjects", headers=second_headers).json() == []
    assert client.patch(f"/api/v1/academics/subjects/{subject_id}/records/{record['id']}", headers=second_headers, json={"marks_obtained": 70}).status_code == 404

    invalid = client.post(f"/api/v1/academics/subjects/{subject_id}/records", headers=first_headers, json={
        "assessment_name": "Invalid", "marks_obtained": 81, "maximum_marks": 80,
    })
    assert invalid.status_code == 422
    assert client.patch(f"/api/v1/academics/subjects/{subject_id}/records/{record['id']}", headers=first_headers, json={"maximum_marks": None}).status_code == 422
    updated = client.patch(f"/api/v1/academics/subjects/{subject_id}/records/{record['id']}", headers=first_headers, json={"marks_obtained": 76})
    assert updated.status_code == 200 and updated.json()["percentage"] == 95.0
    assert client.delete(f"/api/v1/academics/subjects/{subject_id}", headers=first_headers).status_code == 204
    assert client.get(f"/api/v1/academics/subjects/{subject_id}/records", headers=first_headers).status_code == 404


def test_skill_gap_role_editing_and_authorization(client):
    _, first_headers = register(client, "skills.first@example.com")
    _, second_headers = register(client, "skills.second@example.com")
    skill = client.post("/api/v1/skills", headers=first_headers, json={
        "name": "Python", "category": "technical", "proficiency": 2,
    })
    assert skill.status_code == 201
    role = client.post("/api/v1/career-roles", headers=first_headers, json={
        "name": "My Python Role",
        "requirements": [{"skill_name": "Python", "required_proficiency": 4}, {"skill_name": "SQL", "required_proficiency": 3}],
    })
    assert role.status_code == 201
    role_id = role.json()["id"]
    gap = client.get(f"/api/v1/skill-gaps?role_id={role_id}", headers=first_headers).json()
    assert gap["skill_alignment_percentage"] == 50.0
    assert gap["gaps"][0]["gap"] == 2
    assert gap["gaps"][1]["missing_assessment"] is True
    assert client.get(f"/api/v1/career-roles/{role_id}", headers=second_headers).status_code == 404
    assert client.patch("/api/v1/skills/1", headers=first_headers, json={"proficiency": 6}).status_code == 422

    templates = client.get("/api/v1/career-roles", headers=first_headers)
    template = next(item for item in templates.json() if item["name"] == "Python Developer")
    assert template["is_template"] is True
    assert client.patch(f"/api/v1/career-roles/{template['id']}", headers=first_headers, json={"name": "Shared edit"}).status_code == 403


def test_projects_certifications_roadmap_progress_and_interview(client):
    _, headers = register(client, "records.owner@example.com")
    project = client.post("/api/v1/projects", headers=headers, json={
        "title": "Study Planner", "technologies": ["Python", "SQLite"], "project_url": "https://example.com/study-planner",
    })
    assert project.status_code == 201
    project_id = project.json()["id"]
    assert client.get(f"/api/v1/projects/{project_id}", headers=headers).json()["title"] == "Study Planner"
    assert client.patch(f"/api/v1/projects/{project_id}", headers=headers, json={"title": "Updated Planner"}).status_code == 200

    bad_cert = client.post("/api/v1/certifications", headers=headers, json={
        "title": "Bad date", "issued_on": "2026-06-01", "expires_on": "2026-05-01",
    })
    assert bad_cert.status_code == 422
    cert = client.post("/api/v1/certifications", headers=headers, json={"title": "Python Basics", "issuer": "Example Org"})
    assert cert.status_code == 201
    assert client.delete(f"/api/v1/certifications/{cert.json()['id']}", headers=headers).status_code == 204

    plan = client.post("/api/v1/roadmaps", headers=headers, json={
        "title": "Personal plan",
        "content": {"priority_skills": ["SQL"], "weekly_goals": [{"week": 1, "goal": "Practice queries"}]},
    })
    assert plan.status_code == 201
    plan_id = plan.json()["id"]
    task = client.post(f"/api/v1/roadmaps/{plan_id}/tasks", headers=headers, json={"title": "Complete SQL practice"})
    assert task.status_code == 201
    task_id = task.json()["id"]
    assert client.patch(f"/api/v1/roadmaps/{plan_id}/tasks/{task_id}", headers=headers, json={"is_completed": True}).json()["is_completed"] is True
    progress = client.get("/api/v1/progress/summary", headers=headers).json()
    assert progress["completed_task_count"] == 1
    assert progress["roadmap_completion_percentage"] == 100.0

    interview = client.post("/api/v1/interviews/sessions", headers=headers, json={
        "target_role": "Python Developer", "questions": ["What is a dictionary?"],
    })
    assert interview.status_code == 201
    session_id = interview.json()["id"]
    answered = client.post(f"/api/v1/interviews/sessions/{session_id}/answers", headers=headers, json={
        "question_index": 0, "answer": "A mapping of keys to values.",
    })
    assert answered.status_code == 200
    assert answered.json()["answers"][0]["answer"] == "A mapping of keys to values."
    assert client.post(f"/api/v1/interviews/sessions/{session_id}/answers", headers=headers, json={
        "question_index": 3, "answer": "Out of range",
    }).status_code == 422
    # Phase 5 requires a saved target role before either Gemini workflow can run.
    assert client.post("/api/v1/roadmaps/generate", headers=headers).status_code == 422
    assert client.post("/api/v1/interviews/questions", headers=headers, json={
        "interview_type": "technical", "difficulty": "beginner", "question_count": 5,
    }).status_code == 422


def test_dashboard_uses_records_and_marks_missing_components(client):
    _, headers = register(client, "dashboard.student@example.com")
    empty = client.get("/api/v1/dashboard/summary", headers=headers).json()
    assert empty["is_demo_data"] is False
    assert empty["academic_average_percentage"] is None
    assert empty["readiness_score"]["score"] is None
    assert "academic_performance" in empty["readiness_score"]["missing_components"]

    subject = client.post("/api/v1/academics/subjects", headers=headers, json={"name": "Databases"}).json()
    client.post(f"/api/v1/academics/subjects/{subject['id']}/records", headers=headers, json={
        "assessment_name": "Quiz 1", "marks_obtained": 18, "maximum_marks": 20,
    })
    populated = client.get("/api/v1/dashboard/summary", headers=headers).json()
    assert populated["academic_average_percentage"] == 90.0
    assert populated["academic_performance"][0]["percentage"] == 90.0
    assert populated["readiness_score"]["score"] == 90.0
    assert populated["readiness_score"]["employability_prediction"] is False


def test_demo_seed_is_safe_repeatable_and_identified(client):
    from app.core.config import settings

    response = client.post("/api/v1/auth/login", json={
        "email": settings.demo_student_email, "password": settings.demo_student_password,
    })
    assert response.status_code == 200
    token = response.json()["access_token"]
    dashboard = client.get("/api/v1/dashboard/summary", headers=bearer_token(client, {"Authorization": f"Bearer {token}"}))
    assert dashboard.status_code == 200
    assert dashboard.json()["is_demo_data"] is True
    assert dashboard.json()["academic_average_percentage"] is not None

