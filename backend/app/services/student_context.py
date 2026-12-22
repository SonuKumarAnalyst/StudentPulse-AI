"""Build minimized, database-backed context for Gemini requests."""

from collections import defaultdict

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.api.deps import get_accessible_role
from app.models.entities import (
    AcademicRecord,
    AcademicSubject,
    CareerRole,
    Certification,
    InterviewPracticeSession,
    Project,
    RoadmapTask,
    RoleSkillRequirement,
    Skill,
    Student,
)


def resolve_target_role(db: Session, student: Student, role_id: int | None = None) -> CareerRole | None:
    """Resolve an explicit role or the student's saved career goal, respecting ownership."""
    if role_id is not None:
        return get_accessible_role(db, role_id, student.id)
    if not student.career_goal:
        return None
    return db.scalar(select(CareerRole).where(
        func.lower(CareerRole.name) == student.career_goal.lower(),
        or_(CareerRole.is_template.is_(True), CareerRole.owner_student_id == student.id),
    ).order_by(CareerRole.is_template.desc(), CareerRole.id))


def build_student_context(db: Session, student: Student, role: CareerRole | None = None) -> dict:
    """Return facts only; excludes names, email addresses, IDs, and credentials."""
    subjects = list(db.scalars(select(AcademicSubject).where(
        AcademicSubject.student_id == student.id,
    ).order_by(AcademicSubject.name)))
    records = list(db.scalars(select(AcademicRecord).where(AcademicRecord.student_id == student.id)))
    records_by_subject = defaultdict(list)
    for record in records:
        records_by_subject[record.subject_id].append(record)

    academic_subjects = []
    total_marks = 0.0
    total_maximum = 0.0
    for subject in subjects:
        subject_records = records_by_subject[subject.id]
        marks = sum(item.marks_obtained for item in subject_records)
        maximum = sum(item.maximum_marks for item in subject_records)
        total_marks += marks
        total_maximum += maximum
        academic_subjects.append({
            "subject": subject.name,
            "code": subject.code,
            "assessment_count": len(subject_records),
            "marks_obtained_total": round(marks, 2),
            "maximum_marks_total": round(maximum, 2),
            "percentage": round(marks / maximum * 100, 2) if maximum else None,
            "assessments": [
                {
                    "assessment_name": item.assessment_name,
                    "marks_obtained": item.marks_obtained,
                    "maximum_marks": item.maximum_marks,
                    "term": item.term,
                    "assessment_date": item.assessment_date.isoformat() if item.assessment_date else None,
                }
                for item in subject_records
            ],
        })

    skills = list(db.scalars(select(Skill).where(
        Skill.student_id == student.id,
    ).order_by(Skill.category, Skill.name)))
    role_requirements = []
    if role is not None:
        role_requirements = list(db.scalars(select(RoleSkillRequirement).where(
            RoleSkillRequirement.role_id == role.id,
        ).order_by(RoleSkillRequirement.skill_name)))
    skill_lookup = {(skill.name.casefold(), skill.category): skill.proficiency for skill in skills}
    gaps = []
    for requirement in role_requirements:
        current = next((value for (name, _category), value in skill_lookup.items()
                        if name == requirement.skill_name.casefold()), None)
        gaps.append({
            "skill": requirement.skill_name,
            "current_proficiency": current,
            "required_proficiency": requirement.required_proficiency,
            "gap": max(requirement.required_proficiency - current, 0) if current is not None else None,
            "missing_assessment": current is None,
        })

    projects = list(db.scalars(select(Project).where(Project.student_id == student.id).order_by(Project.created_at)))
    certifications = list(db.scalars(select(Certification).where(Certification.student_id == student.id).order_by(Certification.created_at)))
    roadmap_tasks = list(db.scalars(select(RoadmapTask).where(RoadmapTask.student_id == student.id)))
    interview_sessions = list(db.scalars(select(InterviewPracticeSession).where(
        InterviewPracticeSession.student_id == student.id,
    ).order_by(InterviewPracticeSession.created_at)))
    interview_summaries = []
    for session in interview_sessions:
        evaluations = (session.feedback or {}).get("evaluations", [])
        scores = [item.get("evaluation", {}).get("score") for item in evaluations]
        scores = [score for score in scores if isinstance(score, (int, float))]
        interview_summaries.append({
            "target_role": session.target_role,
            "interview_type": session.interview_type,
            "difficulty": session.difficulty,
            "question_count": len(session.questions or []),
            "answered_count": len(session.answers or []),
            "evaluated_count": len(scores),
            "average_evaluation_score": round(sum(scores) / len(scores), 1) if scores else None,
        })

    missing_information = []
    if not student.degree and not student.course:
        missing_information.append("Degree and course details are not on file.")
    if student.semester is None:
        missing_information.append("Current semester is not on file.")
    if not academic_subjects or not records:
        missing_information.append("No academic assessment marks are on file.")
    if not skills:
        missing_information.append("No student skill self-assessments are on file.")
    if not student.career_goal:
        missing_information.append("No career goal is selected on the student profile.")
    if student.career_goal and role is None:
        missing_information.append("The saved career goal has no accessible role benchmark.")
    if not projects:
        missing_information.append("No projects are on file.")
    if not certifications:
        missing_information.append("No certifications are on file.")

    profile = {
        "degree": student.degree,
        "course": student.course,
        "semester": student.semester,
        "career_goal": student.career_goal,
        "current_skill_level": student.current_skill_level,
        "technical_interests": student.technical_interests or [],
    }
    role_data = None
    if role is not None:
        role_data = {
            "name": role.name,
            "description": role.description,
            "benchmark_note": role.benchmark_note,
            "is_template": role.is_template,
            "requirements": [
                {
                    "skill": item.skill_name,
                    "required_proficiency": item.required_proficiency,
                }
                for item in role_requirements
            ],
            "skill_gaps": gaps,
        }

    return {
        "student_profile": profile,
        "academic_performance": {
            "overall_average_percentage": round(total_marks / total_maximum * 100, 2) if total_maximum else None,
            "subjects": academic_subjects,
        },
        "skills": [
            {"name": skill.name, "category": skill.category, "proficiency": skill.proficiency}
            for skill in skills
        ],
        "career_role": role_data,
        "projects": [
            {"title": project.title, "description": project.description, "technologies": project.technologies or [],
             "category": project.category, "status": project.status,
             "skills_demonstrated": project.skills_demonstrated or []}
            for project in projects
        ],
        "certifications": [
            {"title": certification.title, "issuer": certification.issuer, "category": certification.category,
             "issued_on": certification.issued_on.isoformat() if certification.issued_on else None}
            for certification in certifications
        ],
        "roadmap_progress": {
            "task_count": len(roadmap_tasks),
            "completed_task_count": sum(task.is_completed for task in roadmap_tasks),
        },
        "interview_performance": interview_summaries,
        "missing_information": missing_information,
    }
