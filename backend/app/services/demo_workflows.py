"""Deterministic fallback suggestions derived from a student's saved records."""

from app.schemas.entities import (
    AIRecommendation,
    GeneratedRoadmap,
    ProjectRecommendation,
    RoadmapOverview,
    WeeklyGoal,
)


def build_demo_roadmap(context: dict, role_name: str) -> GeneratedRoadmap:
    """Build a clearly non-AI roadmap using only observed skill/academic facts."""
    gaps = context.get("career_role", {}).get("skill_gaps", [])
    focus_skills = [item["skill"] for item in gaps if item.get("missing_assessment") or (item.get("gap") or 0) > 0]
    if not focus_skills:
        focus_skills = [item["skill"] for item in gaps[:3]]

    subjects = context.get("academic_performance", {}).get("subjects", [])
    overall = context.get("academic_performance", {}).get("overall_average_percentage")
    weaker_subjects = [
        item for item in subjects
        if item.get("percentage") is not None and overall is not None
        and item["percentage"] <= overall - 10
    ]

    recommendations = []
    for skill in focus_skills[:5]:
        recommendations.append(AIRecommendation(
            title=f"Practice {skill}",
            explanation=f"The saved {role_name} benchmark identifies {skill} as a required skill.",
            reason=f"Your records show {skill} is missing or below the benchmark proficiency.",
            priority="high",
            suggested_action=f"Complete a focused {skill} exercise and record a self-assessment when ready.",
            related_item=skill,
            related_type="skill",
        ))
    for subject in weaker_subjects[:3]:
        recommendations.append(AIRecommendation(
            title=f"Review {subject['subject']}",
            explanation=f"The saved assessment average for {subject['subject']} is {subject['percentage']:.1f}%, at least 10 percentage points below your overall recorded average ({overall:.1f}%).",
            reason="This comparison is calculated from your saved marks.",
            priority="medium",
            suggested_action=f"Review a recent {subject['subject']} topic and add a new assessment when available.",
            related_item=subject["subject"],
            related_type="subject",
        ))
    if not recommendations:
        recommendations.append(AIRecommendation(
            title="Keep your profile current",
            explanation="The saved records do not currently show a measurable skill gap or lower-performing subject.",
            reason="The rule-based fallback found no recorded gap to prioritize.",
            priority="low",
            suggested_action="Add recent assessments and skill self-assessments to make this fallback more specific.",
            related_type="general",
        ))

    weekly_goals = []
    for week in range(1, 5):
        skill = focus_skills[(week - 1) % len(focus_skills)] if focus_skills else role_name
        objective = (
            f"Practice {skill} using a small role-related exercise."
            if focus_skills else f"Complete a practical learning exercise for {role_name}."
        )
        weekly_goals.append(WeeklyGoal(
            week=week,
            goal=f"Week {week}: build and apply {skill} knowledge",
            learning_objectives=[objective],
            skills_to_develop=[skill],
            topics_to_study=[f"Core concepts and beginner exercises for {skill}"],
            practical_activities=[f"Complete one small {skill} exercise and save the result."],
            recommended_resources=[f"Use official documentation or course material for {skill}."],
            expected_outcome=f"A completed {skill} exercise and a note of what you learned.",
        ))

    project_skill = focus_skills[0] if focus_skills else role_name
    return GeneratedRoadmap(
        title=f"Rule-based {role_name} learning plan (demo mode)",
        overview=RoadmapOverview(
            career_goal=role_name,
            current_skill_level=context.get("student_profile", {}).get("current_skill_level"),
            main_skill_gaps=focus_skills[:20],
            recommended_duration_weeks=4,
            learning_strategy="A deterministic fallback: practice one role-related skill each week and keep evidence of each exercise. Suggestions use saved skill gaps and academic records where available.",
            current_strengths=[],
            missing_information=context.get("missing_information", []),
        ),
        priority_skills=focus_skills[:20],
        weekly_goals=weekly_goals,
        project_recommendations=[ProjectRecommendation(
            title=f"{role_name} portfolio exercise",
            description=f"Create a small practice project that uses {project_skill}; it is a suggestion, not a completed student project.",
            technologies=[project_skill],
            skills_developed=[project_skill],
            expected_deliverable="A repository or document with the working exercise, a short explanation, and sample output.",
        )],
        learning_resources=[f"Official documentation and learning materials for {skill}." for skill in (focus_skills[:5] or [role_name])],
        milestones=["Complete the first practice exercise.", "Save a working portfolio deliverable.", "Review saved skill assessments and plan the next learning cycle."],
        final_readiness_recommendations=[
            "Complete and document the suggested role-related project before listing it on your profile.",
            "Update your skill assessments and review the current role benchmark before applying.",
        ],
        recommendations=recommendations[:10],
    )
