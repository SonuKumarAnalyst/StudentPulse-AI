"""SQLAlchemy entities for StudentPulse AI."""

from datetime import date, datetime
from typing import Any

from sqlalchemy import Boolean, CheckConstraint, Date, DateTime, Float, ForeignKey, Integer, JSON, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, utc_now


class Student(Base):
    __tablename__ = "students"
    __table_args__ = (CheckConstraint("semester IS NULL OR semester BETWEEN 1 AND 20", name="ck_student_semester_range"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    college: Mapped[str | None] = mapped_column(String(180))
    degree: Mapped[str | None] = mapped_column(String(120))
    course: Mapped[str | None] = mapped_column(String(120))
    semester: Mapped[int | None] = mapped_column(Integer)
    technical_interests: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    career_goal: Mapped[str | None] = mapped_column(String(160))
    current_skill_level: Mapped[str | None] = mapped_column(String(80))
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    subjects: Mapped[list["AcademicSubject"]] = relationship(back_populates="student", cascade="all, delete-orphan")
    academic_records: Mapped[list["AcademicRecord"]] = relationship(back_populates="student", cascade="all, delete-orphan")
    skills: Mapped[list["Skill"]] = relationship(back_populates="student", cascade="all, delete-orphan")
    projects: Mapped[list["Project"]] = relationship(back_populates="student", cascade="all, delete-orphan")
    certifications: Mapped[list["Certification"]] = relationship(back_populates="student", cascade="all, delete-orphan")
    recommendation_plans: Mapped[list["RecommendationPlan"]] = relationship(back_populates="student", cascade="all, delete-orphan")
    roadmap_tasks: Mapped[list["RoadmapTask"]] = relationship(back_populates="student", cascade="all, delete-orphan")
    progress_records: Mapped[list["ProgressRecord"]] = relationship(back_populates="student", cascade="all, delete-orphan")
    interview_sessions: Mapped[list["InterviewPracticeSession"]] = relationship(back_populates="student", cascade="all, delete-orphan")
    learning_goals: Mapped[list["LearningGoal"]] = relationship(back_populates="student", cascade="all, delete-orphan")
    career_roles: Mapped[list["CareerRole"]] = relationship(back_populates="owner")
    revoked_tokens: Mapped[list["RevokedToken"]] = relationship(back_populates="student", cascade="all, delete-orphan")


class AcademicSubject(Base):
    __tablename__ = "academic_subjects"
    __table_args__ = (UniqueConstraint("student_id", "name", name="uq_subject_student_name"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    student_id: Mapped[int] = mapped_column(ForeignKey("students.id", ondelete="CASCADE"), index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(140), nullable=False)
    code: Mapped[str | None] = mapped_column(String(40))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    student: Mapped[Student] = relationship(back_populates="subjects")
    records: Mapped[list["AcademicRecord"]] = relationship(back_populates="subject", cascade="all, delete-orphan")


class AcademicRecord(Base):
    __tablename__ = "academic_records"
    __table_args__ = (CheckConstraint(
        "maximum_marks > 0 AND marks_obtained >= 0 AND marks_obtained <= maximum_marks",
        name="ck_academic_record_marks_range",
    ),)

    id: Mapped[int] = mapped_column(primary_key=True)
    student_id: Mapped[int] = mapped_column(ForeignKey("students.id", ondelete="CASCADE"), index=True, nullable=False)
    subject_id: Mapped[int] = mapped_column(ForeignKey("academic_subjects.id", ondelete="CASCADE"), index=True, nullable=False)
    assessment_name: Mapped[str] = mapped_column(String(120), nullable=False)
    marks_obtained: Mapped[float] = mapped_column(Float, nullable=False)
    maximum_marks: Mapped[float] = mapped_column(Float, nullable=False)
    assessment_date: Mapped[date | None] = mapped_column(Date)
    term: Mapped[str | None] = mapped_column(String(80))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    student: Mapped[Student] = relationship(back_populates="academic_records")
    subject: Mapped[AcademicSubject] = relationship(back_populates="records")

    @property
    def percentage(self) -> float:
        return round(self.marks_obtained / self.maximum_marks * 100, 2) if self.maximum_marks else 0.0


class Skill(Base):
    __tablename__ = "skills"
    __table_args__ = (
        UniqueConstraint("student_id", "name", "category", name="uq_skill_student_name_category"),
        CheckConstraint("proficiency BETWEEN 1 AND 5", name="ck_skill_proficiency_range"),
        CheckConstraint("category IN ('technical', 'soft')", name="ck_skill_category"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    student_id: Mapped[int] = mapped_column(ForeignKey("students.id", ondelete="CASCADE"), index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    category: Mapped[str] = mapped_column(String(20), nullable=False)
    proficiency: Mapped[int] = mapped_column(Integer, nullable=False)
    assessed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    student: Mapped[Student] = relationship(back_populates="skills")
    progress_records: Mapped[list["ProgressRecord"]] = relationship(back_populates="skill")


class CareerRole(Base):
    __tablename__ = "career_roles"

    id: Mapped[int] = mapped_column(primary_key=True)
    owner_student_id: Mapped[int | None] = mapped_column(ForeignKey("students.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(140), index=True, nullable=False)
    description: Mapped[str | None] = mapped_column(Text)
    benchmark_note: Mapped[str] = mapped_column(String(240), default="Prototype reference benchmark; editable by the owner.", nullable=False)
    is_template: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    owner: Mapped[Student | None] = relationship(back_populates="career_roles")
    requirements: Mapped[list["RoleSkillRequirement"]] = relationship(back_populates="role", cascade="all, delete-orphan")
    recommendation_plans: Mapped[list["RecommendationPlan"]] = relationship(back_populates="target_role")
    interview_sessions: Mapped[list["InterviewPracticeSession"]] = relationship(back_populates="career_role")


class RoleSkillRequirement(Base):
    __tablename__ = "role_skill_requirements"
    __table_args__ = (
        UniqueConstraint("role_id", "skill_name", name="uq_role_skill_name"),
        CheckConstraint("required_proficiency BETWEEN 1 AND 5", name="ck_role_requirement_proficiency_range"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    role_id: Mapped[int] = mapped_column(ForeignKey("career_roles.id", ondelete="CASCADE"), index=True, nullable=False)
    skill_name: Mapped[str] = mapped_column(String(120), nullable=False)
    required_proficiency: Mapped[int] = mapped_column(Integer, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    role: Mapped[CareerRole] = relationship(back_populates="requirements")


class Project(Base):
    __tablename__ = "projects"

    id: Mapped[int] = mapped_column(primary_key=True)
    student_id: Mapped[int] = mapped_column(ForeignKey("students.id", ondelete="CASCADE"), index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    description: Mapped[str | None] = mapped_column(Text)
    technologies: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    category: Mapped[str] = mapped_column(String(80), default="General", nullable=False)
    project_url: Mapped[str | None] = mapped_column(String(500))
    github_url: Mapped[str | None] = mapped_column(String(500))
    live_demo_url: Mapped[str | None] = mapped_column(String(500))
    start_date: Mapped[date | None] = mapped_column(Date)
    completion_date: Mapped[date | None] = mapped_column(Date)
    status: Mapped[str] = mapped_column(String(20), default="planned", nullable=False, index=True)
    skills_demonstrated: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    student: Mapped[Student] = relationship(back_populates="projects")


class Certification(Base):
    __tablename__ = "certifications"
    __table_args__ = (CheckConstraint(
        "issued_on IS NULL OR expires_on IS NULL OR expires_on >= issued_on",
        name="ck_certification_date_order",
    ),)

    id: Mapped[int] = mapped_column(primary_key=True)
    student_id: Mapped[int] = mapped_column(ForeignKey("students.id", ondelete="CASCADE"), index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    issuer: Mapped[str | None] = mapped_column(String(160))
    category: Mapped[str] = mapped_column(String(80), default="General", nullable=False)
    credential_id: Mapped[str | None] = mapped_column(String(160))
    credential_url: Mapped[str | None] = mapped_column(String(500))
    issued_on: Mapped[date | None] = mapped_column(Date)
    expires_on: Mapped[date | None] = mapped_column(Date)
    verification_status: Mapped[str] = mapped_column(String(30), default="self_reported", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    student: Mapped[Student] = relationship(back_populates="certifications")


class RecommendationPlan(Base):
    __tablename__ = "recommendation_plans"
    __table_args__ = (CheckConstraint("source IN ('manual', 'demo', 'gemini')", name="ck_recommendation_source"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    student_id: Mapped[int] = mapped_column(ForeignKey("students.id", ondelete="CASCADE"), index=True, nullable=False)
    target_role_id: Mapped[int | None] = mapped_column(ForeignKey("career_roles.id", ondelete="SET NULL"))
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    content: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    source: Mapped[str] = mapped_column(String(20), default="manual", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    student: Mapped[Student] = relationship(back_populates="recommendation_plans")
    target_role: Mapped[CareerRole | None] = relationship(back_populates="recommendation_plans")
    tasks: Mapped[list["RoadmapTask"]] = relationship(back_populates="plan", cascade="all, delete-orphan")


class RoadmapTask(Base):
    __tablename__ = "roadmap_tasks"
    __table_args__ = (CheckConstraint("priority IN ('low', 'medium', 'high')", name="ck_roadmap_task_priority"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    student_id: Mapped[int] = mapped_column(ForeignKey("students.id", ondelete="CASCADE"), index=True, nullable=False)
    plan_id: Mapped[int] = mapped_column(ForeignKey("recommendation_plans.id", ondelete="CASCADE"), index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    description: Mapped[str | None] = mapped_column(Text)
    category: Mapped[str] = mapped_column(String(60), default="learning", nullable=False)
    priority: Mapped[str] = mapped_column(String(20), default="medium", nullable=False)
    due_date: Mapped[date | None] = mapped_column(Date)
    is_completed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    student: Mapped[Student] = relationship(back_populates="roadmap_tasks")
    plan: Mapped[RecommendationPlan] = relationship(back_populates="tasks")
    progress_records: Mapped[list["ProgressRecord"]] = relationship(back_populates="roadmap_task")


class ProgressRecord(Base):
    __tablename__ = "progress_records"

    id: Mapped[int] = mapped_column(primary_key=True)
    student_id: Mapped[int] = mapped_column(ForeignKey("students.id", ondelete="CASCADE"), index=True, nullable=False)
    skill_id: Mapped[int | None] = mapped_column(ForeignKey("skills.id", ondelete="SET NULL"), index=True)
    roadmap_task_id: Mapped[int | None] = mapped_column(ForeignKey("roadmap_tasks.id", ondelete="SET NULL"), index=True)
    record_type: Mapped[str] = mapped_column(String(40), nullable=False)
    previous_value: Mapped[float | None] = mapped_column(Float)
    current_value: Mapped[float | None] = mapped_column(Float)
    details: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    recorded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    student: Mapped[Student] = relationship(back_populates="progress_records")
    skill: Mapped[Skill | None] = relationship(back_populates="progress_records")
    roadmap_task: Mapped[RoadmapTask | None] = relationship(back_populates="progress_records")


class LearningGoal(Base):
    __tablename__ = "learning_goals"
    __table_args__ = (CheckConstraint("target_value IS NULL OR target_value > 0", name="ck_learning_goal_target_positive"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    student_id: Mapped[int] = mapped_column(ForeignKey("students.id", ondelete="CASCADE"), index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    description: Mapped[str | None] = mapped_column(Text)
    category: Mapped[str] = mapped_column(String(60), default="learning", nullable=False)
    target_value: Mapped[float | None] = mapped_column(Float)
    current_value: Mapped[float] = mapped_column(Float, default=0, nullable=False)
    unit: Mapped[str] = mapped_column(String(40), default="tasks", nullable=False)
    due_date: Mapped[date | None] = mapped_column(Date)
    is_completed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    student: Mapped[Student] = relationship(back_populates="learning_goals")


class InterviewPracticeSession(Base):
    __tablename__ = "interview_practice_sessions"

    id: Mapped[int] = mapped_column(primary_key=True)
    student_id: Mapped[int] = mapped_column(ForeignKey("students.id", ondelete="CASCADE"), index=True, nullable=False)
    career_role_id: Mapped[int | None] = mapped_column(ForeignKey("career_roles.id", ondelete="SET NULL"))
    target_role: Mapped[str] = mapped_column(String(140), nullable=False)
    interview_type: Mapped[str] = mapped_column(String(20), default="technical", nullable=False)
    difficulty: Mapped[str] = mapped_column(String(20), default="intermediate", nullable=False)
    questions: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    answers: Mapped[list[dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)
    feedback: Mapped[dict[str, Any] | None] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    student: Mapped[Student] = relationship(back_populates="interview_sessions")
    career_role: Mapped[CareerRole | None] = relationship(back_populates="interview_sessions")


class RevokedToken(Base):
    """JWT identifier revocation records, removed after their expiry."""

    __tablename__ = "revoked_tokens"

    id: Mapped[int] = mapped_column(primary_key=True)
    student_id: Mapped[int] = mapped_column(ForeignKey("students.id", ondelete="CASCADE"), index=True, nullable=False)
    token_jti: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    revoked_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    student: Mapped[Student] = relationship(back_populates="revoked_tokens")
