"""SQLite schema, relationship, foreign-key, and seed-safety checks."""

from sqlalchemy import func, inspect, select
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.db.initialize import seed_demo_data
from app.db.session import build_engine, normalize_database_url
from app.models.base import Base
from app.models.entities import AcademicRecord, AcademicSubject, CareerRole, Student


def test_sqlite_schema_foreign_keys_and_persistence(tmp_path):
    engine = build_engine(f"sqlite:///{(tmp_path / 'persist.db').as_posix()}")
    Base.metadata.create_all(engine)
    expected = {
        "students", "academic_subjects", "academic_records", "skills", "career_roles",
        "role_skill_requirements", "projects", "certifications", "recommendation_plans",
        "roadmap_tasks", "progress_records", "interview_practice_sessions",
        "revoked_tokens",
    }
    assert expected.issubset(set(inspect(engine).get_table_names()))

    with Session(engine) as db:
        student = Student(full_name="Fictional Test", email="persist@example.com", password_hash=hash_password("test-password-value"))
        subject = AcademicSubject(name="Databases", student=student)
        record = AcademicRecord(
            student=student,
            subject=subject,
            assessment_name="Quiz",
            marks_obtained=9,
            maximum_marks=10,
        )
        db.add(record)
        db.commit()
        record_id = record.id

    with Session(engine) as db:
        persisted = db.get(AcademicRecord, record_id)
        assert persisted is not None
        assert persisted.percentage == 90.0
        assert persisted.student.full_name == "Fictional Test"
        db.delete(persisted.student)
        db.commit()
        assert db.scalar(select(func.count()).select_from(AcademicRecord)) == 0

    engine.dispose()


def test_demo_seed_is_idempotent(tmp_path):
    from sqlalchemy.orm import sessionmaker
    from app.core.config import settings

    test_engine = build_engine(f"sqlite:///{(tmp_path / 'seed-repeat.db').as_posix()}")
    Base.metadata.create_all(test_engine)
    session_factory = sessionmaker(bind=test_engine)
    with session_factory() as db:
        seed_demo_data(db)
        seed_demo_data(db)
        assert db.scalar(select(func.count()).select_from(Student).where(Student.email == settings.demo_student_email)) == 1
        assert db.scalar(select(func.count()).select_from(CareerRole).where(CareerRole.is_template.is_(True))) == 3
    test_engine.dispose()


def test_postgres_connection_urls_select_psycopg_driver():
    assert normalize_database_url("postgresql://user:password@localhost/studentpulse") == (
        "postgresql+psycopg://user:password@localhost/studentpulse"
    )
    assert normalize_database_url("postgres://user:password@localhost/studentpulse") == (
        "postgresql+psycopg://user:password@localhost/studentpulse"
    )
    assert normalize_database_url("postgresql+psycopg://user:password@localhost/studentpulse") == (
        "postgresql+psycopg://user:password@localhost/studentpulse"
    )
