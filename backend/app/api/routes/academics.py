"""Subject and academic assessment CRUD plus transparent calculations."""

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_student
from app.db.session import get_db
from app.models.entities import AcademicRecord, AcademicSubject, Student
from app.schemas.entities import (
    AcademicRecordCreate,
    AcademicRecordOut,
    AcademicRecordUpdate,
    SubjectCreate,
    SubjectOut,
    SubjectUpdate,
)

router = APIRouter(prefix="/academics", tags=["academic performance"])


def owned_subject(db: Session, subject_id: int, student_id: int) -> AcademicSubject:
    subject = db.scalar(select(AcademicSubject).where(
        AcademicSubject.id == subject_id,
        AcademicSubject.student_id == student_id,
    ))
    if subject is None:
        raise HTTPException(status_code=404, detail="Subject not found.")
    return subject


def owned_record(db: Session, record_id: int, student_id: int, subject_id: int | None = None) -> AcademicRecord:
    query = select(AcademicRecord).where(AcademicRecord.id == record_id, AcademicRecord.student_id == student_id)
    if subject_id is not None:
        query = query.where(AcademicRecord.subject_id == subject_id)
    record = db.scalar(query)
    if record is None:
        raise HTTPException(status_code=404, detail="Academic record not found.")
    return record


@router.get("/subjects", response_model=list[SubjectOut])
def list_subjects(db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    return list(db.scalars(select(AcademicSubject).where(AcademicSubject.student_id == student.id).order_by(AcademicSubject.name)))


@router.post("/subjects", response_model=SubjectOut, status_code=status.HTTP_201_CREATED)
def create_subject(payload: SubjectCreate, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    subject = AcademicSubject(student_id=student.id, **payload.model_dump())
    db.add(subject)
    db.commit()
    db.refresh(subject)
    return subject


@router.get("/subjects/{subject_id}", response_model=SubjectOut)
def read_subject(subject_id: int, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    return owned_subject(db, subject_id, student.id)


@router.patch("/subjects/{subject_id}", response_model=SubjectOut)
def update_subject(subject_id: int, payload: SubjectUpdate, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    subject = owned_subject(db, subject_id, student.id)
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(subject, key, value)
    db.commit()
    db.refresh(subject)
    return subject


@router.delete("/subjects/{subject_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_subject(subject_id: int, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    subject = owned_subject(db, subject_id, student.id)
    db.delete(subject)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/subjects/{subject_id}/records", response_model=list[AcademicRecordOut])
def list_records(subject_id: int, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    owned_subject(db, subject_id, student.id)
    return list(db.scalars(select(AcademicRecord).where(
        AcademicRecord.student_id == student.id,
        AcademicRecord.subject_id == subject_id,
    ).order_by(AcademicRecord.assessment_date, AcademicRecord.created_at)))


@router.post("/subjects/{subject_id}/records", response_model=AcademicRecordOut, status_code=status.HTTP_201_CREATED)
def create_record(subject_id: int, payload: AcademicRecordCreate, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    owned_subject(db, subject_id, student.id)
    record = AcademicRecord(student_id=student.id, subject_id=subject_id, **payload.model_dump())
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


@router.patch("/subjects/{subject_id}/records/{record_id}", response_model=AcademicRecordOut)
def update_record(subject_id: int, record_id: int, payload: AcademicRecordUpdate, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    owned_subject(db, subject_id, student.id)
    record = owned_record(db, record_id, student.id, subject_id)
    changes = payload.model_dump(exclude_unset=True)
    marks = changes.get("marks_obtained", record.marks_obtained)
    maximum = changes.get("maximum_marks", record.maximum_marks)
    if marks is not None and maximum is not None and (maximum <= 0 or marks > maximum):
        raise HTTPException(status_code=422, detail="Marks must be non-negative and cannot exceed a positive maximum.")
    for key, value in changes.items():
        setattr(record, key, value)
    db.commit()
    db.refresh(record)
    return record


@router.delete("/subjects/{subject_id}/records/{record_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_record(subject_id: int, record_id: int, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    owned_subject(db, subject_id, student.id)
    record = owned_record(db, record_id, student.id, subject_id)
    db.delete(record)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/summary")
def academic_summary(db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    subjects = list(db.scalars(select(AcademicSubject).where(AcademicSubject.student_id == student.id).order_by(AcademicSubject.name)))
    records = list(db.scalars(select(AcademicRecord).where(AcademicRecord.student_id == student.id)))
    totals = {}
    for record in records:
        total = totals.setdefault(record.subject_id, {"marks": 0.0, "maximum": 0.0, "records": 0})
        total["marks"] += record.marks_obtained
        total["maximum"] += record.maximum_marks
        total["records"] += 1
    breakdown = [
        {
            "subject_id": subject.id,
            "subject": subject.name,
            "record_count": totals.get(subject.id, {}).get("records", 0),
            "percentage": round(totals[subject.id]["marks"] / totals[subject.id]["maximum"] * 100, 2)
            if subject.id in totals and totals[subject.id]["maximum"] else None,
        }
        for subject in subjects
    ]
    populated = [item for item in breakdown if item["percentage"] is not None]
    total_marks = sum(record.marks_obtained for record in records)
    max_marks = sum(record.maximum_marks for record in records)
    return {
        "record_count": len(records),
        "overall_average_percentage": round(total_marks / max_marks * 100, 2) if max_marks else None,
        "subjects": breakdown,
        "weaker_subjects": sorted(populated, key=lambda item: item["percentage"])[:3],
    }
