"""Regression coverage for security and persistence fixes."""

from conftest import register


def test_profile_cannot_change_email(client):
    student, headers = register(client, "security@example.com")
    response = client.patch("/api/v1/profile/me", headers=headers, json={"email": "changed@example.com"})
    assert response.status_code == 403
    assert client.get("/api/v1/profile/me", headers=headers).json()["email"] == student["email"]


def test_roadmap_content_patch_and_goal_reopening(client):
    _, headers = register(client, "patches@example.com")
    plan = client.post("/api/v1/roadmaps", headers=headers, json={"title": "Plan", "content": {}}).json()
    response = client.patch(f"/api/v1/roadmaps/{plan['id']}", headers=headers, json={"content": {"priority_skills": ["SQL"]}})
    assert response.status_code == 200
    assert response.json()["content"]["priority_skills"] == ["SQL"]
    goal = client.post("/api/v1/progress/goals", headers=headers, json={"title": "Practice", "target_value": 2, "current_value": 2}).json()
    response = client.patch(f"/api/v1/progress/goals/{goal['id']}", headers=headers, json={"is_completed": False})
    assert response.status_code == 200 and response.json()["is_completed"] is False


def test_null_portfolio_fields_and_export(client):
    _, headers = register(client, "portfolio@example.com")
    project = client.post("/api/v1/projects", headers=headers, json={"title": "Project"}).json()
    for field in ("category", "status", "skills_demonstrated"):
        response = client.patch(f"/api/v1/projects/{project['id']}", headers=headers, json={field: None})
        assert response.status_code == 422
    cert = client.post("/api/v1/certifications", headers=headers, json={"title": "Certificate"}).json()
    assert client.patch(f"/api/v1/certifications/{cert['id']}", headers=headers, json={"category": None}).status_code == 422
    exported = client.get("/api/v1/profile/export", headers=headers).json()
    assert exported["career_roles"] == [] and exported["progress_records"] == []
