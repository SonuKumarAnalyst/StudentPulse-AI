"""Dashboard and indicative readiness calculations based on persisted records."""

from collections import defaultdict

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.entities import (
    AcademicRecord,
    AcademicSubject,
    CareerRole,
    Certification,
    InterviewPracticeSession,
    Project,
    ProgressRecord,
    RecommendationPlan,
    RoadmapTask,
    Skill,
    Student,
)

READINESS_WEIGHTS = {
    "academic_performance": settings.readiness_weight_academic,
    "skill_alignment": settings.readiness_weight_skills,
    "projects_and_experience": settings.readiness_weight_projects,
    "interview_preparation": settings.readiness_weight_interviews,
    "learning_progress": settings.readiness_weight_learning,
}
READINESS_METHODS = {
    "academic_performance": "Total marks obtained divided by total maximum marks, multiplied by 100.",
    "skill_alignment": "Mean of assessed role skills, using current proficiency divided by target proficiency and capped at 100; unassessed role skills are listed as missing.",
    "projects_and_experience": "Up to 20 points per completed or in-progress project/certification entry, capped at 100; planned projects add no points.",
    "interview_preparation": "Mean of persisted Gemini answer evaluation scores converted from 0–10 to 0–100.",
    "learning_progress": "Completed roadmap tasks divided by all persisted roadmap tasks, multiplied by 100.",
}


def build_dashboard(db: Session, student: Student) -> dict:
    subjects = list(db.scalars(select(AcademicSubject).where(AcademicSubject.student_id == student.id)))
    records = list(db.scalars(select(AcademicRecord).where(AcademicRecord.student_id == student.id)))
    skills = list(db.scalars(select(Skill).where(Skill.student_id == student.id)))
    projects = list(db.scalars(select(Project).where(Project.student_id == student.id)))
    certifications = list(db.scalars(select(Certification).where(Certification.student_id == student.id)))
    plans = list(db.scalars(select(RecommendationPlan).where(
        RecommendationPlan.student_id == student.id,
    ).order_by(RecommendationPlan.created_at.desc())))
    tasks = list(db.scalars(select(RoadmapTask).where(RoadmapTask.student_id == student.id)))
    sessions = list(db.scalars(select(InterviewPracticeSession).where(InterviewPracticeSession.student_id == student.id)))

    record_totals = defaultdict(lambda: {"marks": 0.0, "maximum": 0.0, "count": 0})
    for record in records:
        totals = record_totals[record.subject_id]
        totals["marks"] += record.marks_obtained
        totals["maximum"] += record.maximum_marks
        totals["count"] += 1
    subject_performance = [
        {
            "subject": subject.name,
            "assessment_count": record_totals[subject.id]["count"],
            "percentage": round(record_totals[subject.id]["marks"] / record_totals[subject.id]["maximum"] * 100, 2)
            if record_totals[subject.id]["maximum"] else None,
        }
        for subject in subjects
    ]
    maximum = sum(record.maximum_marks for record in records)
    academic_score = round(sum(record.marks_obtained for record in records) / maximum * 100, 2) if maximum else None

    role = None
    if student.career_goal:
        role = db.scalar(select(CareerRole).where(
            func.lower(CareerRole.name) == student.career_goal.lower(),
            (CareerRole.is_template.is_(True)) | (CareerRole.owner_student_id == student.id),
        ).order_by(CareerRole.is_template.desc(), CareerRole.id))
    skill_gap = []
    skill_score = None
    if role and role.requirements:
        skill_by_name = {skill.name.casefold(): skill for skill in skills}
        assessed = []
        for requirement in role.requirements:
            skill = skill_by_name.get(requirement.skill_name.casefold())
            skill_gap.append({
                "skill": requirement.skill_name,
                "current_proficiency": skill.proficiency if skill else None,
                "required_proficiency": requirement.required_proficiency,
                "missing_assessment": skill is None,
            })
            if skill:
                assessed.append(min(skill.proficiency / requirement.required_proficiency, 1) * 100)
        if assessed:
            skill_score = round(sum(assessed) / len(assessed), 2)

    experience_count = sum(project.status == "completed" for project in projects) + sum(
        project.status == "in_progress" for project in projects
    ) + len(certifications)
    project_score = min(experience_count / 5 * 100, 100) if experience_count else None
    session_scores = []
    for interview in sessions:
        evaluations = (interview.feedback or {}).get("evaluations", [])
        scores = [row.get("evaluation", {}).get("score") for row in evaluations]
        scores = [float(score) for score in scores if isinstance(score, (int, float))]
        if scores:
            session_scores.append(sum(scores) / len(scores) * 10)
    interview_score = round(sum(session_scores) / len(session_scores), 2) if session_scores else None
    learning_score = round(sum(task.is_completed for task in tasks) / len(tasks) * 100, 2) if tasks else None

    raw_scores = {
        "academic_performance": academic_score,
        "skill_alignment": skill_score,
        "projects_and_experience": project_score,
        "interview_preparation": interview_score,
        "learning_progress": learning_score,
    }
    available_weight = sum(READINESS_WEIGHTS[key] for key, value in raw_scores.items() if value is not None)
    readiness_score = round(
        sum(value * READINESS_WEIGHTS[key] for key, value in raw_scores.items() if value is not None) / available_weight,
        1,
    ) if available_weight else None
    score_components = {
        key: {
            "weight_percent": READINESS_WEIGHTS[key],
            "score": value,
            "included": value is not None,
            "method": READINESS_METHODS[key],
        }
        for key, value in raw_scores.items()
    }

    recent_activity = []
    for record in sorted(records, key=lambda item: item.created_at, reverse=True)[:5]:
        recent_activity.append({"type": "assessment", "label": f"{record.assessment_name} recorded", "created_at": record.created_at})
    for project in projects:
        recent_activity.append({"type": "project", "label": f"Project {project.status.replace('_', ' ')}: {project.title}", "created_at": project.updated_at})
    for certification in certifications:
        recent_activity.append({"type": "certification", "label": f"Certification added: {certification.title}", "created_at": certification.created_at})
    for task in tasks:
        if task.is_completed:
            recent_activity.append({"type": "roadmap_task", "label": f"Roadmap task completed: {task.title}", "created_at": task.updated_at})
    for session in sessions:
        recent_activity.append({"type": "interview", "label": f"Interview practice: {session.target_role}", "created_at": session.updated_at})
    progress_records = list(db.scalars(select(ProgressRecord).where(
        ProgressRecord.student_id == student.id,
    ).order_by(ProgressRecord.recorded_at.desc()).limit(8)))
    for progress_record in progress_records:
        if progress_record.record_type == "skill_assessment" and progress_record.skill_id is not None:
            skill = db.get(Skill, progress_record.skill_id)
            if skill is not None:
                recent_activity.append({
                    "type": "skill_assessment",
                    "label": f"Skill assessed: {skill.name}",
                    "created_at": progress_record.recorded_at,
                })
    recent_activity.sort(key=lambda item: item["created_at"], reverse=True)

    return {
        "is_demo_data": student.is_demo,
        "readiness_score": {
            "label": "Indicative prototype readiness score",
            "score": readiness_score,
            "components": score_components,
            "included_weight_percent": available_weight,
            "missing_components": [key for key, value in raw_scores.items() if value is None],
            "calculation_note": "Available components are combined using their configured weights, normalized by the included weights. Missing data is excluded and listed. This is an indicative prototype score, not an employability prediction.",
            "employability_prediction": False,
        },
        "academic_average_percentage": academic_score,
        "academic_performance": subject_performance,
        "skills_assessed": len(skills),
        "skill_gap_overview": {"target_role": role.name if role else None, "gaps": skill_gap},
        "projects_count": len(projects),
        "roadmap_progress": {
            "total_tasks": len(tasks),
            "completed_tasks": sum(task.is_completed for task in tasks),
            "completion_percentage": round(sum(task.is_completed for task in tasks) / len(tasks) * 100, 1) if tasks else None,
        },
        "project_status_counts": {
            "planned": sum(project.status == "planned" for project in projects),
            "in_progress": sum(project.status == "in_progress" for project in projects),
            "completed": sum(project.status == "completed" for project in projects),
        },
        "certifications_count": len(certifications),
        "interview_performance": {
            "session_count": len(sessions),
            "evaluated_session_count": len(session_scores),
            "average_score": round(sum(session_scores) / len(session_scores) / 10, 1) if session_scores else None,
        },
        "career_goal": student.career_goal,
        "latest_improvement_plan": plans[0] if plans else None,
        "recent_activity": recent_activity[:8],
    }
