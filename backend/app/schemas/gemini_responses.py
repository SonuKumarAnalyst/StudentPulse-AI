"""Compact provider-facing response schemas for Gemini structured output.

Gemini applies an internal complexity budget to response schemas. These
wire-format models avoid long nested constraints; application schemas still
validate every value after the response is normalized.
"""

from pydantic import BaseModel


class GeminiRoadmapOverview(BaseModel):
    career: str
    level: str
    gaps: list[str]
    duration: int
    strategy: str
    strengths: list[str]
    missing: list[str]


class GeminiRoadmapWeek(BaseModel):
    week: int
    goal: str
    objectives: list[str]
    skills: list[str]
    topics: list[str]
    activities: list[str]
    resources: list[str]
    outcome: str


class GeminiRoadmapProject(BaseModel):
    title: str
    description: str
    technologies: list[str]
    skills: list[str]
    deliverable: str


class GeminiRoadmapRecommendation(BaseModel):
    title: str
    explanation: str
    reason: str
    priority: str
    action: str
    evidence: list[str]
    item: str
    kind: str


class GeminiRoadmapResponse(BaseModel):
    title: str
    overview: GeminiRoadmapOverview
    priority: list[str]
    weeks: list[GeminiRoadmapWeek]
    projects: list[GeminiRoadmapProject]
    resources: list[str]
    milestones: list[str]
    final_steps: list[str]
    recommendations: list[GeminiRoadmapRecommendation]


def _text(value: str, limit: int) -> str:
    return value.strip()[:limit]


def _texts(values: list[str], count: int, length: int = 600) -> list[str]:
    return [_text(value, length) for value in values[:count]]


def normalize_gemini_roadmap(data: dict) -> dict:
    """Map and bound provider data before strict application-schema validation."""
    overview = data.get("overview", {})
    return {
        "title": _text(data.get("title", ""), 180),
        "overview": {
            "career_goal": _text(overview.get("career", ""), 140),
            "current_skill_level": _text(overview.get("level", ""), 120) or None,
            "main_skill_gaps": _texts(overview.get("gaps", []), 20, 180),
            "recommended_duration_weeks": overview.get("duration"),
            "learning_strategy": _text(overview.get("strategy", ""), 1200),
            "current_strengths": _texts(overview.get("strengths", []), 12, 180),
            "missing_information": _texts(overview.get("missing", []), 20, 600),
        },
        "priority_skills": _texts(data.get("priority", []), 20, 180),
        "weekly_goals": [
            {
                "week": item.get("week"),
                "goal": _text(item.get("goal", ""), 400),
                "learning_objectives": _texts(item.get("objectives", []), 8),
                "skills_to_develop": _texts(item.get("skills", []), 12, 180),
                "topics_to_study": _texts(item.get("topics", []), 12),
                "practical_activities": _texts(item.get("activities", []), 12),
                "recommended_resources": _texts(item.get("resources", []), 12),
                "expected_outcome": _text(item.get("outcome", ""), 600),
            }
            for item in data.get("weeks", [])
        ],
        "project_recommendations": [
            {
                "title": _text(item.get("title", ""), 180),
                "description": _text(item.get("description", ""), 1200),
                "technologies": _texts(item.get("technologies", []), 20, 100),
                "skills_developed": _texts(item.get("skills", []), 20, 120),
                "expected_deliverable": _text(item.get("deliverable", ""), 500),
            }
            for item in data.get("projects", [])
        ],
        "learning_resources": _texts(data.get("resources", []), 40),
        "milestones": _texts(data.get("milestones", []), 30),
        "final_readiness_recommendations": _texts(data.get("final_steps", []), 20),
        "recommendations": [
            {
                "title": _text(item.get("title", ""), 180),
                "explanation": _text(item.get("explanation", ""), 900),
                "reason": _text(item.get("reason", ""), 900),
                "priority": item.get("priority") if item.get("priority") in {"high", "medium", "low"} else "medium",
                "suggested_action": _text(item.get("action", ""), 900),
                "evidence": _texts(item.get("evidence", []), 12, 400),
                "related_item": _text(item.get("item", ""), 180) or None,
                "related_type": item.get("kind") if item.get("kind") in {"skill", "subject", "project", "career", "general"} else "general",
            }
            for item in data.get("recommendations", [])
        ],
    }
