"""Create SQLite tables and insert idempotent demonstration records."""

from datetime import datetime, timezone

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import hash_password
from app.db.session import SessionLocal, engine
from app.db.migrations import upgrade_sqlite_schema
from app.models.base import Base
from app.models import entities as _entities  # Import all mappings before create_all.
from app.models.entities import (
    AcademicRecord,
    AcademicSubject,
    CareerRole,
    Certification,
    InterviewPracticeSession,
    ProgressRecord,
    Project,
    RecommendationPlan,
    RoadmapTask,
    RoleSkillRequirement,
    RevokedToken,
    Skill,
    Student,
)


ROLE_TEMPLATES = {
    "Python Developer": {
        "description": "Prototype reference benchmark for a Python development role.",
        "requirements": [("Python", 4), ("SQL", 3), ("APIs", 3), ("Git", 3), ("Communication", 3)],
    },
    "Data Analyst": {
        "description": "Prototype reference benchmark for a data analysis role.",
        "requirements": [("SQL", 4), ("Python", 3), ("Statistics", 4), ("Data Visualization", 3), ("Communication", 3)],
    },
    "Frontend Developer": {
        "description": "Prototype reference benchmark for a frontend development role.",
        "requirements": [("React", 4), ("JavaScript", 4), ("HTML/CSS", 4), ("Git", 3), ("Communication", 3)],
    },
}


def seed_demo_data(db: Session) -> None:
    """Insert one fictional student, sample records, and shared role templates once."""
    for role_name, template in ROLE_TEMPLATES.items():
        role = db.scalar(select(CareerRole).where(CareerRole.is_template.is_(True), CareerRole.name == role_name))
        if role is None:
            role = CareerRole(
                name=role_name,
                description=template["description"],
                benchmark_note="Prototype reference benchmark; requirements are editable in a personal copy.",
                is_template=True,
            )
            role.requirements = [
                RoleSkillRequirement(skill_name=skill_name, required_proficiency=level)
                for skill_name, level in template["requirements"]
            ]
            db.add(role)

    student = db.scalar(select(Student).where(Student.email == settings.demo_student_email.lower()))
    # Keep a previously-created local demo account usable when its example address changes.
    if student is None:
        student = db.scalar(select(Student).where(Student.is_demo.is_(True)).order_by(Student.id).limit(1))
        if student is not None:
            student.email = settings.demo_student_email.lower()
            student.password_hash = hash_password(settings.demo_student_password)
    if student is None:
        student = Student(
            full_name="Maya Demo",
            email=settings.demo_student_email.lower(),
            password_hash=hash_password(settings.demo_student_password),
            college="Example Learning Institute",
            degree="MCA",
            course="Computer Applications",
            semester=1,
            technical_interests=["Python", "Data Analysis", "Web Development"],
            career_goal="Python Developer",
            current_skill_level="Beginner to intermediate",
            is_demo=True,
        )
        db.add(student)
        db.flush()

        subjects = [
            AcademicSubject(name="Discrete Mathematics", code="MTH-101", student=student),
            AcademicSubject(name="Probability & Statistics", code="STA-102", student=student),
            AcademicSubject(name="Linear Algebra", code="MTH-103", student=student),
            AcademicSubject(name="Computer Fundamentals", code="CSE-104", student=student),
            AcademicSubject(name="Java Programming", code="CSE-105", student=student),
        ]
        db.add_all(subjects)
        db.flush()
        for subject, marks in zip(subjects, [74, 78, 68, 82, 86], strict=True):
            db.add(AcademicRecord(
                student_id=student.id,
                subject_id=subject.id,
                assessment_name="Semester 1 assessment",
                marks_obtained=marks,
                maximum_marks=100,
                term="Semester 1",
            ))

        skill_values = [
            ("Python", "technical", 3), ("SQL", "technical", 2), ("React", "technical", 2),
            ("Communication", "soft", 4), ("Git", "technical", 2),
        ]
        skills = [Skill(student_id=student.id, name=name, category=category, proficiency=level) for name, category, level in skill_values]
        db.add_all(skills)
        db.flush()
        for skill in skills:
            db.add(ProgressRecord(
                student_id=student.id,
                skill_id=skill.id,
                record_type="skill_assessment",
                current_value=skill.proficiency,
                details={"source": "demo_seed", "label": "Initial demo assessment"},
            ))

        db.add(Project(
            student_id=student.id,
            title="Task Management System",
            description="A fictional sample project record for demonstrating the profile and dashboard.",
            technologies=["Python", "SQLite"],
            project_url="https://example.com/demo-task-manager",
        ))
        db.add(Certification(
            student_id=student.id,
            title="Foundations of Data Analysis (Demo)",
            issuer="Example Learning Institute",
        ))

        python_role = db.scalar(select(CareerRole).where(CareerRole.name == "Python Developer", CareerRole.is_template.is_(True)))
        plan = RecommendationPlan(
            student_id=student.id,
            target_role_id=python_role.id if python_role else None,
            title="Sample learning plan (demo data)",
            source="demo",
            content={
                "priority_skills": ["SQL", "Python", "Git"],
                "weekly_goals": [
                    {"week": 1, "goal": "Practice SQL joins and filtering."},
                    {"week": 2, "goal": "Build a small Python data project."},
                ],
                "recommended_projects": ["Create a task tracker with a SQLite database."],
                "learning_resources": ["Use official Python and SQLite documentation."],
                "milestones": ["Complete and document one small project."],
            },
        )
        db.add(plan)
        db.flush()
        tasks = [
            RoadmapTask(student_id=student.id, plan_id=plan.id, title="Review SQL joins", priority="high", sort_order=1),
            RoadmapTask(student_id=student.id, plan_id=plan.id, title="Build a Python mini project", priority="medium", sort_order=2),
            RoadmapTask(student_id=student.id, plan_id=plan.id, title="Practice interview questions", priority="medium", sort_order=3),
        ]
        db.add_all(tasks)
        db.add(InterviewPracticeSession(
            student_id=student.id,
            career_role_id=python_role.id if python_role else None,
            target_role="Python Developer",
            questions=["How would you explain a Python dictionary?"],
            answers=[],
            feedback=None,
        ))

    db.commit()


def initialize_database() -> None:
    Base.metadata.create_all(bind=engine)
    upgrade_sqlite_schema(engine)
    with SessionLocal() as db:
        db.execute(delete(RevokedToken).where(RevokedToken.expires_at < datetime.now(timezone.utc)))
        seed_demo_data(db)
