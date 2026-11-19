"""Student-owned certification CRUD."""

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_student
from app.db.session import get_db
from app.models.entities import Certification, Student
from app.schemas.entities import CertificationCreate, CertificationOut, CertificationUpdate

router = APIRouter(prefix="/certifications", tags=["certifications"])


def certification_for_student(db: Session, certification_id: int, student_id: int) -> Certification:
    item = db.scalar(select(Certification).where(Certification.id == certification_id, Certification.student_id == student_id))
    if item is None:
        raise HTTPException(status_code=404, detail="Certification not found.")
    return item


@router.get("", response_model=list[CertificationOut])
def list_certifications(db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    return list(db.scalars(select(Certification).where(Certification.student_id == student.id).order_by(Certification.created_at.desc())))


@router.post("", response_model=CertificationOut, status_code=status.HTTP_201_CREATED)
def create_certification(payload: CertificationCreate, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    values = payload.model_dump()
    if values["credential_url"] is not None:
        values["credential_url"] = str(values["credential_url"])
    item = Certification(student_id=student.id, **values)
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.get("/{certification_id}", response_model=CertificationOut)
def read_certification(certification_id: int, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    return certification_for_student(db, certification_id, student.id)


@router.patch("/{certification_id}", response_model=CertificationOut)
def update_certification(certification_id: int, payload: CertificationUpdate, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    item = certification_for_student(db, certification_id, student.id)
    changes = payload.model_dump(exclude_unset=True)
    if "credential_url" in changes and changes["credential_url"] is not None:
        changes["credential_url"] = str(changes["credential_url"])
    for key, value in changes.items():
        setattr(item, key, value)
    issued = changes.get("issued_on", item.issued_on)
    expires = changes.get("expires_on", item.expires_on)
    if issued and expires and expires < issued:
        raise HTTPException(status_code=422, detail="Expiration date cannot be before issue date.")
    db.commit()
    db.refresh(item)
    return item


@router.delete("/{certification_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_certification(certification_id: int, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    item = certification_for_student(db, certification_id, student.id)
    db.delete(item)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
