"""Authenticated student's profile read and update endpoints."""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_student
from app.db.session import get_db
from app.models.entities import (
    AcademicRecord, AcademicSubject, CareerRole, Certification, InterviewPracticeSession,
    LearningGoal, ProgressRecord, Project, RecommendationPlan, RoadmapTask, Skill, Student,
)
from app.schemas.entities import (
    AcademicRecordOut, CertificationOut, InterviewSessionOut, LearningGoalOut,
    CareerRoleOut, ProgressRecordOut, ProjectOut, RecommendationPlanOut, RoadmapTaskOut, SkillOut, StudentOut,
    StudentProfileUpdate, SubjectOut,
)

router = APIRouter(prefix="/profile", tags=["student profile"])


@router.get("/me", response_model=StudentOut)
def read_profile(student: Student = Depends(get_current_student)):
    return student


@router.patch("/me", response_model=StudentOut)
def update_profile(
    payload: StudentProfileUpdate,
    db: Session = Depends(get_db),
    student: Student = Depends(get_current_student),
):
    changes = payload.model_dump(exclude_unset=True)
    if "email" in changes and changes["email"] != student.email:
        raise HTTPException(status_code=403, detail="Email changes require a verification workflow.")
    changes.pop("email", None)
    if not changes:
        raise HTTPException(status_code=422, detail="Provide at least one profile field to update.")
    if "email" in changes and changes["email"] != student.email:
        duplicate = db.scalar(select(Student).where(Student.email == changes["email"], Student.id != student.id))
        if duplicate:
            raise HTTPException(status_code=409, detail="An account with this email already exists.")
    for key, value in changes.items():
        setattr(student, key, value)
    db.commit()
    db.refresh(student)
    return student


@router.get("/export")
def export_student_data(db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    """Return a JSON export of only the authenticated student's stored records."""
    statements = {
        "academic_subjects": (AcademicSubject, SubjectOut),
        "academic_records": (AcademicRecord, AcademicRecordOut),
        "skills": (Skill, SkillOut),
        "progress_records": (ProgressRecord, ProgressRecordOut),
        "projects": (Project, ProjectOut),
        "certifications": (Certification, CertificationOut),
        "roadmaps": (RecommendationPlan, RecommendationPlanOut),
        "roadmap_tasks": (RoadmapTask, RoadmapTaskOut),
        "learning_goals": (LearningGoal, LearningGoalOut),
        "interview_sessions": (InterviewPracticeSession, InterviewSessionOut),
    }
    exported = {}
    for key, (entity, schema) in statements.items():
        rows = db.scalars(select(entity).where(entity.student_id == student.id)).all()
        exported[key] = [schema.model_validate(row).model_dump(mode="json") for row in rows]
    roles = db.scalars(select(CareerRole).where(CareerRole.owner_student_id == student.id, CareerRole.is_template.is_(False))).all()
    exported["career_roles"] = [CareerRoleOut.model_validate(role).model_dump(mode="json") for role in roles]
    return {
        "application": "StudentPulse AI",
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "profile": StudentOut.model_validate(student).model_dump(mode="json"),
        **exported,
    }
