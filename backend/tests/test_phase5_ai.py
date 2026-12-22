"""Phase 5 Gemini adapter, AI workflow, persistence, and ownership tests."""

import asyncio
from types import SimpleNamespace

import pytest
from google.genai.errors import APIError
from pydantic import BaseModel

from app.core.config import settings
from app.schemas.entities import (
    AIRecommendation,
    GeneratedInterviewQuestion,
    GeneratedInterviewSet,
    ProjectRecommendation,
    GeneratedRoadmap,
    RoadmapOverview,
    StudentAnalysisResponse,
    WeeklyGoal,
)
from app.schemas.gemini_responses import GeminiRoadmapResponse, normalize_gemini_roadmap
from app.services import gemini
from conftest import register


class TinyResponse(BaseModel):
    connected: bool


class FakeAsyncModels:
    def __init__(self, response=None, error=None, delay=0, model_rows=None):
        self.response = response
        self.error = error
        self.delay = delay
        self.model_rows = model_rows or []
        self.request = None

    async def generate_content(self, **kwargs):
        self.request = kwargs
        if self.delay:
            await asyncio.sleep(self.delay)
        if self.error:
            raise self.error
        return self.response

    async def list(self, config=None):
        self.list_config = config

        async def rows():
            for row in self.model_rows:
                yield row

        return rows()


class FakeAsyncClient:
    def __init__(self, models):
        self.models = models
        self.aio = SimpleNamespace(models=models, aclose=self.aclose)
        self.closed = False

    async def aclose(self):
        self.closed = True

    def close(self):
        self.closed = True


def example_roadmap(role_name="Python Developer"):
    goals = [
        WeeklyGoal(
            week=1,
            goal="Strengthen Python fundamentals",
            learning_objectives=["Practice Python data structures"],
            skills_to_develop=["Python"],
            topics_to_study=["Lists and dictionaries"],
            practical_activities=["Write a small command-line tool"],
            recommended_resources=["Python documentation"],
            expected_outcome="A documented CLI exercise.",
        ),
        WeeklyGoal(
            week=2,
            goal="Practice database queries",
            learning_objectives=["Write SQL joins"],
            skills_to_develop=["SQL"],
            topics_to_study=["Joins"],
            practical_activities=["Query sample tables"],
            recommended_resources=["SQLite documentation"],
            expected_outcome="A set of working queries.",
        ),
    ]
    return GeneratedRoadmap(
        title="Python developer learning roadmap",
        overview=RoadmapOverview(
            career_goal=role_name,
            current_skill_level="Beginner",
            main_skill_gaps=["SQL"],
            recommended_duration_weeks=2,
            learning_strategy="Study in short weekly blocks and apply every topic in a small project.",
            current_strengths=["Python"],
            missing_information=[],
        ),
        priority_skills=["SQL"],
        weekly_goals=goals,
        project_recommendations=[ProjectRecommendation(
            title="Role-aligned portfolio exercise",
            description="Build a small project that demonstrates the selected role's core concepts.",
            technologies=["Python", "SQLite"],
            skills_developed=["Python", "SQL"],
            expected_deliverable="A documented repository with sample outputs.",
        )],
        learning_resources=["Python documentation"],
        milestones=["Complete the SQL exercise"],
        final_readiness_recommendations=["Document one practical project."],
        recommendations=[AIRecommendation(
            title="Practice SQL joins",
            explanation="A short query exercise can build familiarity with joins.",
            reason="The selected role benchmark includes SQL.",
            priority="high",
            suggested_action="Complete a small set of inner and left join exercises.",
            related_item="SQL",
            related_type="skill",
        )],
    )


def test_structured_generation_uses_schema_and_returns_validated_data(monkeypatch):
    model = FakeAsyncModels(response=SimpleNamespace(parsed=TinyResponse(connected=True), text='{}'))
    client = FakeAsyncClient(model)
    monkeypatch.setattr(gemini, "_new_client", lambda: client)
    result = asyncio.run(gemini.generate_structured("test prompt", TinyResponse))
    assert result.connected is True
    assert model.request["model"] == settings.gemini_model
    assert model.request["config"].response_mime_type == "application/json"
    assert client.closed is True


def test_roadmap_provider_schema_is_compact_and_normalizes_before_full_validation(monkeypatch):
    roadmap = example_roadmap()
    normalized = normalize_gemini_roadmap({
        "title": roadmap.title,
        "overview": {"career": "Python Developer", "level": "Beginner", "gaps": ["SQL"], "duration": 2,
                     "strategy": "Study in weekly blocks with practical exercises.", "strengths": ["Python"], "missing": []},
        "priority": ["SQL"],
        "weeks": [{"week": 1, "goal": "Practice", "objectives": ["Write queries"], "skills": ["SQL"],
                   "topics": ["Joins"], "activities": ["Build examples"], "resources": ["SQLite docs"], "outcome": "Working queries"},
                  {"week": 2, "goal": "Build", "objectives": ["Create project"], "skills": ["Python"],
                   "topics": ["APIs"], "activities": ["Build a small API"], "resources": ["Python docs"], "outcome": "Documented project"}],
        "projects": [{"title": "Role-aligned portfolio exercise", "description": "Build a small project demonstrating core role concepts.",
                      "technologies": ["Python"], "skills": ["Python"], "deliverable": "A documented repository."}],
        "resources": ["Python documentation"], "milestones": ["Finish project"],
        "final_steps": ["Document one practical project."],
        "recommendations": [{"title": "Practice SQL joins", "explanation": "A query exercise builds familiarity.",
                             "reason": "The role benchmark requires SQL.", "priority": "high", "action": "Practice joins.",
                             "evidence": ["Saved role benchmark"], "item": "SQL", "kind": "skill"}],
    })
    parsed = GeneratedRoadmap.model_validate(normalized)
    assert parsed.overview.career_goal == "Python Developer"
    assert parsed.weekly_goals[0].learning_objectives == ["Write queries"]
    assert parsed.recommendations[0].suggested_action == "Practice joins."
    schema = GeminiRoadmapResponse.model_json_schema()
    schema_text = str(schema)
    assert "maxItems" not in schema_text and "minItems" not in schema_text

    model = FakeAsyncModels(response=SimpleNamespace(parsed=GeminiRoadmapResponse.model_validate({
        "title": roadmap.title,
        "overview": {"career": "Python Developer", "level": "Beginner", "gaps": ["SQL"], "duration": 2,
                     "strategy": "Study in weekly blocks with practical exercises.", "strengths": ["Python"], "missing": []},
        "priority": ["SQL"],
        "weeks": [{"week": 1, "goal": "Practice", "objectives": ["Write queries"], "skills": ["SQL"],
                   "topics": ["Joins"], "activities": ["Build examples"], "resources": ["SQLite docs"], "outcome": "Working queries"},
                  {"week": 2, "goal": "Build", "objectives": ["Create project"], "skills": ["Python"],
                   "topics": ["APIs"], "activities": ["Build a small API"], "resources": ["Python docs"], "outcome": "Documented project"}],
        "projects": [{"title": "Role-aligned portfolio exercise", "description": "Build a small project demonstrating core role concepts.",
                      "technologies": ["Python"], "skills": ["Python"], "deliverable": "A documented repository."}],
        "resources": ["Python documentation"], "milestones": ["Finish project"],
        "final_steps": ["Document one practical project."],
        "recommendations": [{"title": "Practice SQL joins", "explanation": "A query exercise builds familiarity.",
                             "reason": "The role benchmark requires SQL.", "priority": "high", "action": "Practice joins.",
                             "evidence": ["Saved role benchmark"], "item": "SQL", "kind": "skill"}],
    }), text='{}'))
    client = FakeAsyncClient(model)
    monkeypatch.setattr(gemini, "_new_client", lambda: client)
    result = asyncio.run(gemini.generate_structured(
        "prompt", GeneratedRoadmap, generation_schema=GeminiRoadmapResponse,
        output_adapter=normalize_gemini_roadmap,
    ))
    assert model.request["config"].response_schema is GeminiRoadmapResponse
    assert result.overview.career_goal == "Python Developer"


def test_model_discovery_reports_sdk_capabilities(monkeypatch):
    model = SimpleNamespace(
        name="models/gemini-test",
        display_name="Gemini Test",
        supported_actions=["generateContent", "countTokens"],
        input_token_limit=1000,
        output_token_limit=500,
    )
    client = FakeAsyncClient(FakeAsyncModels(model_rows=[model]))
    monkeypatch.setattr(gemini, "_new_client", lambda: client)
    result = asyncio.run(gemini.discover_available_models())
    assert result[0]["name"] == "models/gemini-test"
    assert result[0]["supports_generate_content"] is True
    assert result[0]["input_token_limit"] == 1000
    assert client.closed is True


def test_gemini_missing_key_is_a_safe_configuration_error(monkeypatch):
    monkeypatch.setattr(settings, "gemini_api_key", None)
    with pytest.raises(gemini.GeminiServiceError) as error:
        asyncio.run(gemini.generate_structured("prompt", TinyResponse))
    assert error.value.status_code == 503
    assert "AQ." not in error.value.public_message


@pytest.mark.parametrize("code,expected", [(400, 502), (401, 502), (403, 502), (404, 502), (429, 429), (503, 503)])
def test_provider_error_mapping_is_sanitized(monkeypatch, code, expected):
    model = FakeAsyncModels(error=APIError(code, {"error": {"message": "private provider response"}}))
    monkeypatch.setattr(gemini, "_new_client", lambda: FakeAsyncClient(model))
    with pytest.raises(gemini.GeminiServiceError) as error:
        asyncio.run(gemini.generate_structured("prompt", TinyResponse))
    assert error.value.status_code == expected
    assert "private provider response" not in error.value.public_message
    assert f"HTTP {code}" in error.value.public_message


def test_generation_timeout_is_mapped(monkeypatch):
    monkeypatch.setattr(settings, "gemini_timeout_seconds", 0.01)
    model = FakeAsyncModels(response=SimpleNamespace(parsed=None, text=None), delay=1)
    monkeypatch.setattr(gemini, "_new_client", lambda: FakeAsyncClient(model))
    with pytest.raises(gemini.GeminiServiceError) as error:
        asyncio.run(gemini.generate_structured("prompt", TinyResponse))
    assert error.value.status_code == 504


@pytest.mark.parametrize("text,expected", [(None, "empty"), ("{bad json", "required response format")])
def test_empty_and_malformed_responses_are_rejected(monkeypatch, text, expected):
    model = FakeAsyncModels(response=SimpleNamespace(parsed=None, text=text))
    monkeypatch.setattr(gemini, "_new_client", lambda: FakeAsyncClient(model))
    with pytest.raises(gemini.GeminiServiceError) as error:
        asyncio.run(gemini.generate_structured("prompt", TinyResponse))
    assert error.value.status_code == 502
    assert expected in error.value.public_message


def test_structured_response_with_invalid_schema_is_rejected(monkeypatch):
    model = FakeAsyncModels(response=SimpleNamespace(parsed={"not_connected": True}, text='{}'))
    monkeypatch.setattr(gemini, "_new_client", lambda: FakeAsyncClient(model))
    with pytest.raises(gemini.GeminiServiceError) as error:
        asyncio.run(gemini.generate_structured("prompt", TinyResponse))
    assert error.value.status_code == 502
    assert "required response format" in error.value.public_message


def test_non_api_network_failures_are_sanitized(monkeypatch):
    model = FakeAsyncModels(error=RuntimeError("private connection details"))
    monkeypatch.setattr(gemini, "_new_client", lambda: FakeAsyncClient(model))
    with pytest.raises(gemini.GeminiServiceError) as error:
        asyncio.run(gemini.generate_structured("prompt", TinyResponse))
    assert error.value.status_code == 503
    assert "private connection details" not in error.value.public_message


def test_analysis_uses_student_records_and_returns_source_label(client, monkeypatch):
    student, headers = register(client, "phase5.analysis@example.com")
    subject = client.post("/api/v1/academics/subjects", headers=headers, json={"name": "Linear Algebra"}).json()
    client.post(f"/api/v1/academics/subjects/{subject['id']}/records", headers=headers, json={
        "assessment_name": "Quiz", "marks_obtained": 12, "maximum_marks": 20,
    })
    client.post("/api/v1/skills", headers=headers, json={"name": "Python", "category": "technical", "proficiency": 2})
    observed = {}

    async def fake_analysis(context):
        observed.update(context)
        return StudentAnalysisResponse(
            strengths=["Recorded Python self-assessment"],
            academic_areas_to_improve=["Linear Algebra"],
            technical_skills_to_improve=["Python"],
            important_missing_skills=["SQL"],
            recommended_next_actions=["Practice SQL queries"],
            missing_information=context["missing_information"],
        )

    monkeypatch.setattr("app.api.routes.ai.analyze_student", fake_analysis)
    response = client.post("/api/v1/ai/analyze", headers=headers)
    assert response.status_code == 200, response.text
    result = response.json()
    assert result["source"] == "gemini"
    assert result["analysis"]["academic_areas_to_improve"] == ["Linear Algebra"]
    assert result["analysis"]["missing_information"]
    assert "email" not in observed["student_profile"]
    assert observed["academic_performance"]["subjects"][0]["percentage"] == 60.0
    assert observed["skills"][0]["proficiency"] == 2
    assert student["email"] not in str(observed)


def test_roadmap_generation_persists_plan_tasks_and_recommendations(client, monkeypatch):
    _, headers = register(client, "phase5.roadmap@example.com")
    role = next(item for item in client.get("/api/v1/career-roles", headers=headers).json() if item["name"] == "Python Developer")
    client.patch("/api/v1/profile/me", headers=headers, json={"career_goal": role["name"], "current_skill_level": "Beginner"})
    client.post("/api/v1/skills", headers=headers, json={"name": "Python", "category": "technical", "proficiency": 2})
    monkeypatch.setattr("app.api.routes.roadmaps.generate_roadmap", lambda _context: asyncio.sleep(0, result=example_roadmap()))

    response = client.post("/api/v1/roadmaps/generate", headers=headers)
    assert response.status_code == 201, response.text
    plan = response.json()
    assert plan["source"] == "gemini"
    assert plan["content"]["overview"]["career_goal"] == "Python Developer"
    assert plan["content"]["overview"]["current_skill_level"] == "Beginner"
    assert plan["content"]["overview"]["main_skill_gaps"]
    plan_id = plan["id"]
    tasks = client.get(f"/api/v1/roadmaps/{plan_id}/tasks", headers=headers)
    assert tasks.status_code == 200 and len(tasks.json()) == 2
    recommendation_response = client.get("/api/v1/ai/recommendations", headers=headers, params={"plan_id": plan_id})
    assert recommendation_response.status_code == 200
    assert recommendation_response.json()["recommendations"][0]["priority"] == "high"
    task = tasks.json()[0]
    updated = client.patch(f"/api/v1/roadmaps/{plan_id}/tasks/{task['id']}", headers=headers, json={"is_completed": True})
    assert updated.status_code == 200 and updated.json()["is_completed"] is True
    assert client.get(f"/api/v1/roadmaps/{plan_id}", headers=headers).json()["id"] == plan_id


def test_rule_based_fallback_uses_saved_records_and_is_labeled_demo(client):
    _, headers = register(client, "phase5.fallback@example.com")
    role = next(item for item in client.get("/api/v1/career-roles", headers=headers).json() if item["name"] == "Data Analyst")
    client.patch("/api/v1/profile/me", headers=headers, json={"career_goal": role["name"], "current_skill_level": "Beginner"})
    client.post("/api/v1/skills", headers=headers, json={"name": "SQL", "category": "technical", "proficiency": 1})
    math = client.post("/api/v1/academics/subjects", headers=headers, json={"name": "Statistics"}).json()
    client.post(f"/api/v1/academics/subjects/{math['id']}/records", headers=headers, json={
        "assessment_name": "Midterm", "marks_obtained": 8, "maximum_marks": 20,
    })
    other = client.post("/api/v1/academics/subjects", headers=headers, json={"name": "Communication"}).json()
    client.post(f"/api/v1/academics/subjects/{other['id']}/records", headers=headers, json={
        "assessment_name": "Presentation", "marks_obtained": 16, "maximum_marks": 20,
    })
    response = client.post("/api/v1/roadmaps/generate-demo", headers=headers)
    assert response.status_code == 201, response.text
    plan = response.json()
    assert plan["source"] == "demo"
    assert plan["content"]["overview"]["career_goal"] == "Data Analyst"
    assert "SQL" in plan["content"]["overview"]["main_skill_gaps"]
    assert any(item["related_item"] == "Statistics" for item in plan["content"]["recommendations"])
    assert len(plan["content"]["weekly_goals"]) == 4
    assert "demo mode" in plan["title"]
    tasks = client.get(f"/api/v1/roadmaps/{plan['id']}/tasks", headers=headers)
    assert tasks.status_code == 200 and len(tasks.json()) == 4
    recommendations = client.get("/api/v1/ai/recommendations", headers=headers, params={"plan_id": plan["id"]})
    assert recommendations.json()["source"] == "demo"


def test_roadmap_and_recommendation_ownership(client, monkeypatch):
    _, owner_headers = register(client, "phase5.owner@example.com")
    _, other_headers = register(client, "phase5.other@example.com")
    role = next(item for item in client.get("/api/v1/career-roles", headers=owner_headers).json() if item["name"] == "Python Developer")
    client.patch("/api/v1/profile/me", headers=owner_headers, json={"career_goal": role["name"]})
    monkeypatch.setattr("app.api.routes.roadmaps.generate_roadmap", lambda _context: asyncio.sleep(0, result=example_roadmap()))
    created = client.post("/api/v1/roadmaps/generate", headers=owner_headers)
    assert created.status_code == 201, created.text
    plan_id = created.json()["id"]
    task_id = client.get(f"/api/v1/roadmaps/{plan_id}/tasks", headers=owner_headers).json()[0]["id"]
    assert client.get(f"/api/v1/roadmaps/{plan_id}", headers=other_headers).status_code == 404
    assert client.get(f"/api/v1/roadmaps/{plan_id}/tasks", headers=other_headers).status_code == 404
    assert client.patch(f"/api/v1/roadmaps/{plan_id}/tasks/{task_id}", headers=other_headers, json={"is_completed": True}).status_code == 404
    assert client.get("/api/v1/ai/recommendations", headers=other_headers, params={"plan_id": plan_id}).status_code == 404


def test_missing_role_and_invalid_interview_inputs_are_rejected(client):
    _, headers = register(client, "phase5.missing@example.com")
    assert client.post("/api/v1/roadmaps/generate", headers=headers).status_code == 422
    assert client.post("/api/v1/interviews/questions", headers=headers, json={
        "interview_type": "technical", "difficulty": "beginner", "question_count": 5,
    }).status_code == 422
    assert client.post("/api/v1/interviews/questions", headers=headers, json={
        "interview_type": "technical", "difficulty": "expert", "question_count": 5,
    }).status_code == 422


def test_interview_question_generation_persists_owned_session(client, monkeypatch):
    _, headers = register(client, "phase5.interview@example.com")
    role = next(item for item in client.get("/api/v1/career-roles", headers=headers).json() if item["name"] == "Data Analyst")
    generated = GeneratedInterviewSet(questions=[
        GeneratedInterviewQuestion(
            question="How would you use a SQL join to combine related records?",
            category="technical", difficulty="intermediate", related_skill="SQL",
        ),
        GeneratedInterviewQuestion(
            question="How do you check an analysis before sharing its results?",
            category="technical", difficulty="intermediate", related_skill="Data Analysis",
        ),
    ])

    async def fake_questions(_context, role_name, interview_type, difficulty, count):
        assert role_name == "Data Analyst"
        assert interview_type == "technical" and difficulty == "intermediate" and count == 2
        return generated

    monkeypatch.setattr("app.api.routes.interviews.generate_interview_questions", fake_questions)
    response = client.post("/api/v1/interviews/questions", headers=headers, json={
        "career_role_id": role["id"], "interview_type": "technical", "difficulty": "intermediate", "question_count": 2,
    })
    assert response.status_code == 201, response.text
    result = response.json()
    assert result["career_role"] == "Data Analyst" and len(result["questions"]) == 2
    sessions = client.get("/api/v1/interviews/sessions", headers=headers).json()
    assert sessions[0]["id"] == result["session_id"]
    assert sessions[0]["questions"] == [item["question"] for item in result["questions"]]


@pytest.mark.parametrize("role_name,difficulty,interview_type", [
    ("Python Developer", "beginner", "behavioral"),
    ("Frontend Developer", "advanced", "technical"),
])
def test_interview_generation_respects_selected_role_type_and_difficulty(
    client, monkeypatch, role_name, difficulty, interview_type,
):
    _, headers = register(client, f"phase5.{role_name.split()[0].lower()}.{difficulty}@example.com")
    roles = client.get("/api/v1/career-roles", headers=headers).json()
    role = next(item for item in roles if item["name"] == role_name)
    observed = {}

    async def fake_questions(_context, actual_role, actual_type, actual_difficulty, count):
        observed.update(role=actual_role, type=actual_type, difficulty=actual_difficulty, count=count)
        return GeneratedInterviewSet(questions=[GeneratedInterviewQuestion(
            question="Describe how you would approach a small task in this role.",
            category=actual_type, difficulty=actual_difficulty,
        )])

    monkeypatch.setattr("app.api.routes.interviews.generate_interview_questions", fake_questions)
    response = client.post("/api/v1/interviews/questions", headers=headers, json={
        "career_role_id": role["id"], "interview_type": interview_type,
        "difficulty": difficulty, "question_count": 1,
    })
    assert response.status_code == 201, response.text
    assert observed == {"role": role_name, "type": interview_type, "difficulty": difficulty, "count": 1}

@pytest.mark.parametrize("requested,expected", [("hr", "behavioral"), ("custom", "mixed")])
def test_interview_formats_and_job_context(client, monkeypatch, requested, expected):
    _, headers = register(client, f"interview.{requested}@example.com")
    role = client.get("/api/v1/career-roles", headers=headers).json()[0]

    async def fake_questions(context, role_name, interview_type, difficulty, count):
        assert interview_type == expected
        assert context["interview_job_description"] == "Prepare reports for a small team."
        assert context["interview_focus_area"] == "Reporting"
        return GeneratedInterviewSet(questions=[GeneratedInterviewQuestion(
            question="How would you explain a report to your team?",
            category="behavioral", difficulty=difficulty,
        )])

    monkeypatch.setattr("app.api.routes.interviews.generate_interview_questions", fake_questions)
    response = client.post("/api/v1/interviews/questions", headers=headers, json={
        "career_role_id": role["id"], "interview_type": requested,
        "difficulty": "beginner", "question_count": 1, "focus_area": "Reporting",
        "job_description": "Prepare reports for a small team.",
    })
    assert response.status_code == 201, response.text
    assert response.json()["interview_type"] == requested
    session = client.get(f"/api/v1/interviews/sessions/{response.json()['session_id']}", headers=headers).json()
    assert session["feedback"]["configuration"]["job_description"] == "Prepare reports for a small team."


@pytest.mark.parametrize("level,score,expected", [
    ("beginner", 9, "intermediate"),
    ("advanced", 9, "advanced"),
    ("intermediate", 3, "beginner"),
    ("beginner", 2, "beginner"),
    ("intermediate", None, "intermediate"),
    ("intermediate", 6, "intermediate"),
])
def test_follow_up_difficulty_bounds(level, score, expected):
    from app.api.routes.interviews import follow_up_difficulty

    assert follow_up_difficulty(level, score) == expected
