"""Database-backed dashboard analytics."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_student
from app.db.session import get_db
from app.models.entities import Student
from app.services.analytics import build_dashboard

router = APIRouter(prefix="/dashboard", tags=["dashboard analytics"])


@router.get("/summary")
def dashboard_summary(db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    """Return metrics calculated from this student's persisted records."""
    return build_dashboard(db, student)
