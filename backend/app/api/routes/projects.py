"""Student-owned project CRUD."""

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_student
from app.db.session import get_db
from app.models.entities import Project, Student
from app.schemas.entities import ProjectCreate, ProjectOut, ProjectUpdate

router = APIRouter(prefix="/projects", tags=["projects"])

URL_FIELDS = ("project_url", "github_url", "live_demo_url")


def normalize_project_urls(values: dict) -> dict:
    for field in URL_FIELDS:
        if field in values and values[field] is not None:
            values[field] = str(values[field])
    return values


def project_for_student(db: Session, project_id: int, student_id: int) -> Project:
    project = db.scalar(select(Project).where(Project.id == project_id, Project.student_id == student_id))
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found.")
    return project


@router.get("", response_model=list[ProjectOut])
def list_projects(db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    return list(db.scalars(select(Project).where(Project.student_id == student.id).order_by(Project.created_at.desc())))


@router.post("", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
def create_project(payload: ProjectCreate, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    values = normalize_project_urls(payload.model_dump())
    project = Project(student_id=student.id, **values)
    db.add(project)
    db.commit()
    db.refresh(project)
    return project


@router.get("/{project_id}", response_model=ProjectOut)
def read_project(project_id: int, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    return project_for_student(db, project_id, student.id)


@router.patch("/{project_id}", response_model=ProjectOut)
def update_project(project_id: int, payload: ProjectUpdate, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    project = project_for_student(db, project_id, student.id)
    changes = normalize_project_urls(payload.model_dump(exclude_unset=True))
    for key, value in changes.items():
        setattr(project, key, value)
    start_date = project.start_date
    completion_date = project.completion_date
    if start_date and completion_date and completion_date < start_date:
        raise HTTPException(status_code=422, detail="Completion date cannot be before the start date.")
    db.commit()
    db.refresh(project)
    return project


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(project_id: int, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    project = project_for_student(db, project_id, student.id)
    db.delete(project)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
