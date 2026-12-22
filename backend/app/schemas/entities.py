"""Pydantic request and response schemas."""

from datetime import date, datetime
from typing import Any, ClassVar, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, HttpUrl, field_validator, model_validator


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class PatchModel(BaseModel):
    non_nullable_fields: ClassVar[tuple[str, ...]] = ()

    @model_validator(mode="after")
    def reject_explicit_nulls(self):
        for field_name in self.non_nullable_fields:
            if field_name in self.model_fields_set and getattr(self, field_name) is None:
                raise ValueError(f"{field_name} cannot be null.")
        return self


class StudentCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=10, max_length=128)
    college: str | None = Field(default=None, max_length=180)
    degree: str | None = Field(default=None, max_length=120)
    course: str | None = Field(default=None, max_length=120)
    semester: int | None = Field(default=None, ge=1, le=20)
    technical_interests: list[str] = Field(default_factory=list, max_length=30)
    career_goal: str | None = Field(default=None, max_length=160)
    current_skill_level: str | None = Field(default=None, max_length=80)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).lower()

    @field_validator("full_name")
    @classmethod
    def trim_name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Name cannot be blank.")
        return value


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).lower()


class StudentProfileUpdate(PatchModel):
    non_nullable_fields = ("full_name", "email")
    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    email: EmailStr | None = None
    college: str | None = Field(default=None, max_length=180)
    degree: str | None = Field(default=None, max_length=120)
    course: str | None = Field(default=None, max_length=120)
    semester: int | None = Field(default=None, ge=1, le=20)
    technical_interests: list[str] | None = Field(default=None, max_length=30)
    career_goal: str | None = Field(default=None, max_length=160)
    current_skill_level: str | None = Field(default=None, max_length=80)

    @field_validator("full_name")
    @classmethod
    def trim_full_name(cls, value: str | None) -> str | None:
        if value is None:
            return value
        value = value.strip()
        if not value:
            raise ValueError("Name cannot be blank.")
        return value

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr | None) -> str | None:
        return str(value).lower() if value else None


class StudentOut(ORMModel):
    id: int
    full_name: str
    email: EmailStr
    college: str | None
    degree: str | None
    course: str | None
    semester: int | None
    technical_interests: list[str]
    career_goal: str | None
    current_skill_level: str | None
    is_demo: bool
    created_at: datetime
    updated_at: datetime


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    student: StudentOut


class SubjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=140)
    code: str | None = Field(default=None, max_length=40)


class SubjectUpdate(PatchModel):
    non_nullable_fields = ("name",)
    name: str | None = Field(default=None, min_length=1, max_length=140)
    code: str | None = Field(default=None, max_length=40)


class SubjectOut(ORMModel):
    id: int
    student_id: int
    name: str
    code: str | None
    created_at: datetime
    updated_at: datetime


class AcademicRecordCreate(BaseModel):
    assessment_name: str = Field(min_length=1, max_length=120)
    marks_obtained: float = Field(ge=0)
    maximum_marks: float = Field(gt=0)
    assessment_date: date | None = None
    term: str | None = Field(default=None, max_length=80)

    @field_validator("assessment_name")
    @classmethod
    def trim_assessment_name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Assessment name cannot be blank.")
        return value

    @model_validator(mode="after")
    def marks_within_maximum(self):
        if self.marks_obtained > self.maximum_marks:
            raise ValueError("Marks obtained cannot exceed maximum marks.")
        return self


class AcademicRecordUpdate(PatchModel):
    non_nullable_fields = ("assessment_name", "marks_obtained", "maximum_marks")
    assessment_name: str | None = Field(default=None, min_length=1, max_length=120)
    marks_obtained: float | None = Field(default=None, ge=0)
    maximum_marks: float | None = Field(default=None, gt=0)
    assessment_date: date | None = None
    term: str | None = Field(default=None, max_length=80)

    @field_validator("assessment_name")
    @classmethod
    def trim_assessment_name(cls, value: str | None) -> str | None:
        if value is None:
            return value
        value = value.strip()
        if not value:
            raise ValueError("Assessment name cannot be blank.")
        return value


class AcademicRecordOut(ORMModel):
    id: int
    student_id: int
    subject_id: int
    assessment_name: str
    marks_obtained: float
    maximum_marks: float
    assessment_date: date | None
    term: str | None
    percentage: float
    created_at: datetime
    updated_at: datetime


class SkillCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    category: Literal["technical", "soft"]
    proficiency: int = Field(ge=1, le=5)

    @field_validator("name")
    @classmethod
    def trim_name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Skill name cannot be blank.")
        return value


class SkillUpdate(PatchModel):
    non_nullable_fields = ("name", "category", "proficiency")
    name: str | None = Field(default=None, min_length=1, max_length=120)
    category: Literal["technical", "soft"] | None = None
    proficiency: int | None = Field(default=None, ge=1, le=5)

    @field_validator("name")
    @classmethod
    def trim_name(cls, value: str | None) -> str | None:
        if value is None:
            return value
        value = value.strip()
        if not value:
            raise ValueError("Skill name cannot be blank.")
        return value


class SkillOut(ORMModel):
    id: int
    student_id: int
    name: str
    category: str
    proficiency: int
    assessed_at: datetime
    created_at: datetime
    updated_at: datetime


class RoleRequirementInput(BaseModel):
    skill_name: str = Field(min_length=1, max_length=120)
    required_proficiency: int = Field(ge=1, le=5)

    @field_validator("skill_name")
    @classmethod
    def trim_skill_name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Required skill name cannot be blank.")
        return value


class RoleRequirementOut(ORMModel):
    id: int
    role_id: int
    skill_name: str
    required_proficiency: int
    created_at: datetime
    updated_at: datetime


class CareerRoleCreate(BaseModel):
    name: str = Field(min_length=2, max_length=140)
    description: str | None = None
    benchmark_note: str = Field(default="Editable personal role benchmark.", max_length=240)
    requirements: list[RoleRequirementInput] = Field(default_factory=list, max_length=100)

    @field_validator("name")
    @classmethod
    def trim_name(cls, value: str) -> str:
        value = value.strip()
        if len(value) < 2:
            raise ValueError("Career role name must contain at least two characters.")
        return value


class CareerRoleUpdate(PatchModel):
    non_nullable_fields = ("name", "benchmark_note")
    name: str | None = Field(default=None, min_length=2, max_length=140)
    description: str | None = None
    benchmark_note: str | None = Field(default=None, max_length=240)

    @field_validator("name")
    @classmethod
    def trim_name(cls, value: str | None) -> str | None:
        if value is None:
            return value
        value = value.strip()
        if len(value) < 2:
            raise ValueError("Career role name must contain at least two characters.")
        return value


class CareerRoleOut(ORMModel):
    id: int
    owner_student_id: int | None
    name: str
    description: str | None
    benchmark_note: str
    is_template: bool
    requirements: list[RoleRequirementOut]
    created_at: datetime
    updated_at: datetime


class ProjectCreate(BaseModel):
    title: str = Field(min_length=1, max_length=180)
    description: str | None = None
    technologies: list[str] = Field(default_factory=list, max_length=50)
    category: str = Field(default="General", min_length=1, max_length=80)
    project_url: HttpUrl | None = None
    github_url: HttpUrl | None = None
    live_demo_url: HttpUrl | None = None
    start_date: date | None = None
    completion_date: date | None = None
    status: Literal["planned", "in_progress", "completed"] = "planned"
    skills_demonstrated: list[str] = Field(default_factory=list, max_length=30)

    @field_validator("title")
    @classmethod
    def trim_title(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Project title cannot be blank.")
        return value

    @model_validator(mode="after")
    def valid_project_dates(self):
        if self.start_date and self.completion_date and self.completion_date < self.start_date:
            raise ValueError("Completion date cannot be before the start date.")
        return self


class ProjectUpdate(PatchModel):
    non_nullable_fields = ("title", "technologies", "category", "status", "skills_demonstrated")
    title: str | None = Field(default=None, min_length=1, max_length=180)
    description: str | None = None
    technologies: list[str] | None = Field(default=None, max_length=50)
    category: str | None = Field(default=None, min_length=1, max_length=80)
    project_url: HttpUrl | None = None
    github_url: HttpUrl | None = None
    live_demo_url: HttpUrl | None = None
    start_date: date | None = None
    completion_date: date | None = None
    status: Literal["planned", "in_progress", "completed"] | None = None
    skills_demonstrated: list[str] | None = Field(default=None, max_length=30)

    @field_validator("title")
    @classmethod
    def trim_title(cls, value: str | None) -> str | None:
        if value is None:
            return value
        value = value.strip()
        if not value:
            raise ValueError("Project title cannot be blank.")
        return value


class ProjectOut(ORMModel):
    id: int
    student_id: int
    title: str
    description: str | None
    technologies: list[str]
    category: str
    project_url: str | None
    github_url: str | None
    live_demo_url: str | None
    start_date: date | None
    completion_date: date | None
    status: str
    skills_demonstrated: list[str]
    created_at: datetime
    updated_at: datetime


class CertificationCreate(BaseModel):
    title: str = Field(min_length=1, max_length=180)
    issuer: str | None = Field(default=None, max_length=160)
    category: str = Field(default="General", min_length=1, max_length=80)
    credential_id: str | None = Field(default=None, max_length=160)
    credential_url: HttpUrl | None = None
    issued_on: date | None = None
    expires_on: date | None = None

    @field_validator("title")
    @classmethod
    def trim_title(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Certification title cannot be blank.")
        return value

    @model_validator(mode="after")
    def valid_dates(self):
        if self.issued_on and self.expires_on and self.expires_on < self.issued_on:
            raise ValueError("Expiration date cannot be before issue date.")
        return self


class CertificationUpdate(PatchModel):
    non_nullable_fields = ("title", "category")
    title: str | None = Field(default=None, min_length=1, max_length=180)
    issuer: str | None = Field(default=None, max_length=160)
    category: str | None = Field(default=None, min_length=1, max_length=80)
    credential_id: str | None = Field(default=None, max_length=160)
    credential_url: HttpUrl | None = None
    issued_on: date | None = None
    expires_on: date | None = None

    @field_validator("title")
    @classmethod
    def trim_title(cls, value: str | None) -> str | None:
        if value is None:
            return value
        value = value.strip()
        if not value:
            raise ValueError("Certification title cannot be blank.")
        return value


class CertificationOut(ORMModel):
    id: int
    student_id: int
    title: str
    issuer: str | None
    category: str
    credential_id: str | None
    credential_url: str | None
    issued_on: date | None
    expires_on: date | None
    verification_status: str
    created_at: datetime
    updated_at: datetime


class RoadmapOverview(BaseModel):
    career_goal: str = Field(min_length=2, max_length=140)
    current_skill_level: str | None = Field(default=None, max_length=120)
    main_skill_gaps: list[str] = Field(default_factory=list, max_length=20)
    recommended_duration_weeks: int = Field(ge=1, le=52)
    learning_strategy: str = Field(min_length=10, max_length=1200)
    current_strengths: list[str] = Field(default_factory=list, max_length=12)
    missing_information: list[str] = Field(default_factory=list, max_length=20)


class WeeklyGoal(BaseModel):
    week: int = Field(ge=1, le=52)
    goal: str = Field(min_length=1, max_length=400)
    learning_objectives: list[str] = Field(default_factory=list, max_length=8)
    skills_to_develop: list[str] = Field(default_factory=list, max_length=12)
    topics_to_study: list[str] = Field(default_factory=list, max_length=12)
    practical_activities: list[str] = Field(default_factory=list, max_length=12)
    recommended_resources: list[str] = Field(default_factory=list, max_length=12)
    expected_outcome: str | None = Field(default=None, max_length=600)


class ProjectRecommendation(BaseModel):
    title: str = Field(min_length=2, max_length=180)
    description: str = Field(min_length=10, max_length=1200)
    technologies: list[str] = Field(default_factory=list, max_length=20)
    skills_developed: list[str] = Field(default_factory=list, max_length=20)
    expected_deliverable: str = Field(min_length=5, max_length=500)


class AIRecommendation(BaseModel):
    title: str = Field(min_length=2, max_length=180)
    explanation: str = Field(min_length=5, max_length=900)
    reason: str = Field(min_length=5, max_length=900)
    priority: Literal["high", "medium", "low"]
    suggested_action: str = Field(min_length=5, max_length=900)
    evidence: list[str] = Field(default_factory=list, max_length=12)
    related_item: str | None = Field(default=None, max_length=180)
    related_type: Literal["skill", "subject", "project", "career", "general"] = "general"


class StudentAnalysisResponse(BaseModel):
    strengths: list[str] = Field(default_factory=list, max_length=12)
    academic_areas_to_improve: list[str] = Field(default_factory=list, max_length=12)
    technical_skills_to_improve: list[str] = Field(default_factory=list, max_length=16)
    soft_skills_to_improve: list[str] = Field(default_factory=list, max_length=16)
    important_missing_skills: list[str] = Field(default_factory=list, max_length=20)
    readiness_observations: list[str] = Field(default_factory=list, max_length=12)
    recommended_next_actions: list[str] = Field(default_factory=list, max_length=12)
    missing_information: list[str] = Field(default_factory=list, max_length=20)


class AIAnalysisOut(BaseModel):
    source: Literal["gemini"] = "gemini"
    analysis: StudentAnalysisResponse
    data_basis: list[str] = Field(default_factory=list)
    generated_at: datetime


class AIRecommendationsOut(BaseModel):
    plan_id: int | None = None
    plan_title: str | None = None
    source: Literal["gemini", "demo", "none"] = "none"
    recommendations: list[AIRecommendation] = Field(default_factory=list)


class GeneratedRoadmap(BaseModel):
    title: str = Field(min_length=5, max_length=180)
    overview: RoadmapOverview
    priority_skills: list[str] = Field(default_factory=list, max_length=20)
    weekly_goals: list[WeeklyGoal] = Field(min_length=1, max_length=52)
    project_recommendations: list[ProjectRecommendation] = Field(min_length=1, max_length=12)
    learning_resources: list[str] = Field(min_length=1, max_length=40)
    milestones: list[str] = Field(min_length=1, max_length=30)
    final_readiness_recommendations: list[str] = Field(min_length=1, max_length=20)
    recommendations: list[AIRecommendation] = Field(min_length=1, max_length=30)

    @model_validator(mode="after")
    def validate_week_sequence(self):
        weeks = [item.week for item in self.weekly_goals]
        if len(set(weeks)) != len(weeks) or weeks != sorted(weeks):
            raise ValueError("Weekly roadmap entries must use unique ascending week numbers.")
        if weeks and weeks[-1] > self.overview.recommended_duration_weeks:
            raise ValueError("The roadmap duration must include every planned week.")
        if any(not goal.learning_objectives for goal in self.weekly_goals):
            raise ValueError("Every roadmap week must include at least one learning objective.")
        required_weekly_fields = (
            "skills_to_develop", "topics_to_study", "practical_activities",
            "recommended_resources", "expected_outcome",
        )
        for goal in self.weekly_goals:
            if any(not getattr(goal, field) for field in required_weekly_fields):
                raise ValueError("Every roadmap week must include skills, topics, activities, resources, and an expected outcome.")
        return self


class InterviewQuestionRequest(BaseModel):
    career_role_id: int | None = None
    interview_type: Literal["technical", "behavioral", "mixed", "hr", "custom"]
    difficulty: Literal["beginner", "intermediate", "advanced"]
    question_count: int = Field(default=5, ge=1, le=15)
    duration_minutes: Literal[10, 20, 30] = 20
    answer_mode: Literal["text", "voice", "both"] = "text"
    interview_mode: Literal["text", "voice", "in_person"] = "text"
    focus_area: str | None = Field(default=None, max_length=120)
    job_description: str | None = Field(default=None, max_length=2000)


class GeneratedInterviewQuestion(BaseModel):
    question: str = Field(min_length=10, max_length=600)
    category: Literal["technical", "behavioral"]
    difficulty: Literal["beginner", "intermediate", "advanced"]
    related_skill: str | None = Field(default=None, max_length=120)


class GeneratedInterviewSet(BaseModel):
    questions: list[GeneratedInterviewQuestion] = Field(min_length=1, max_length=15)


class InterviewQuestionGenerationOut(BaseModel):
    session_id: int
    career_role: str
    interview_type: Literal["technical", "behavioral", "mixed", "hr", "custom"]
    difficulty: Literal["beginner", "intermediate", "advanced"]
    questions: list[GeneratedInterviewQuestion] = Field(min_length=1, max_length=15)


class PlanContent(BaseModel):
    priority_skills: list[str] = Field(default_factory=list)
    weekly_goals: list[WeeklyGoal] = Field(default_factory=list)
    recommended_projects: list[str] = Field(default_factory=list)
    learning_resources: list[str] = Field(default_factory=list)
    milestones: list[str] = Field(default_factory=list)
    overview: RoadmapOverview | None = None
    project_recommendations: list[ProjectRecommendation] = Field(default_factory=list)
    final_readiness_recommendations: list[str] = Field(default_factory=list)
    recommendations: list[AIRecommendation] = Field(default_factory=list)


class RecommendationPlanCreate(BaseModel):
    title: str = Field(min_length=1, max_length=180)
    target_role_id: int | None = None
    content: PlanContent

    @field_validator("title")
    @classmethod
    def trim_title(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Plan title cannot be blank.")
        return value


class RecommendationPlanUpdate(PatchModel):
    non_nullable_fields = ("title", "content")
    title: str | None = Field(default=None, min_length=1, max_length=180)
    target_role_id: int | None = None
    content: PlanContent | None = None

    @field_validator("title")
    @classmethod
    def trim_title(cls, value: str | None) -> str | None:
        if value is None:
            return value
        value = value.strip()
        if not value:
            raise ValueError("Plan title cannot be blank.")
        return value


class RecommendationPlanOut(ORMModel):
    id: int
    student_id: int
    target_role_id: int | None
    title: str
    content: PlanContent
    source: Literal["manual", "demo", "gemini"]
    created_at: datetime
    updated_at: datetime


class RoadmapTaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=180)
    description: str | None = None
    category: str = Field(default="learning", max_length=60)
    priority: Literal["low", "medium", "high"] = "medium"
    due_date: date | None = None
    sort_order: int = Field(default=0, ge=0)

    @field_validator("title")
    @classmethod
    def trim_title(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Task title cannot be blank.")
        return value


class RoadmapTaskUpdate(PatchModel):
    non_nullable_fields = ("title", "category", "priority", "is_completed", "sort_order")
    title: str | None = Field(default=None, min_length=1, max_length=180)
    description: str | None = None
    category: str | None = Field(default=None, max_length=60)
    priority: Literal["low", "medium", "high"] | None = None
    due_date: date | None = None
    is_completed: bool | None = None
    sort_order: int | None = Field(default=None, ge=0)

    @field_validator("title")
    @classmethod
    def trim_title(cls, value: str | None) -> str | None:
        if value is None:
            return value
        value = value.strip()
        if not value:
            raise ValueError("Task title cannot be blank.")
        return value


class RoadmapTaskOut(ORMModel):
    id: int
    student_id: int
    plan_id: int
    title: str
    description: str | None
    category: str
    priority: str
    due_date: date | None
    is_completed: bool
    sort_order: int
    created_at: datetime
    updated_at: datetime


class ProgressRecordOut(ORMModel):
    id: int
    student_id: int
    skill_id: int | None
    roadmap_task_id: int | None
    record_type: str
    previous_value: float | None
    current_value: float | None
    details: dict[str, Any]
    recorded_at: datetime


class LearningGoalCreate(BaseModel):
    title: str = Field(min_length=2, max_length=180)
    description: str | None = Field(default=None, max_length=2000)
    category: Literal["academic", "skill", "project", "career", "learning"] = "learning"
    target_value: float | None = Field(default=None, gt=0, le=100000)
    current_value: float = Field(default=0, ge=0, le=100000)
    unit: str = Field(default="tasks", min_length=1, max_length=40)
    due_date: date | None = None
    is_completed: bool = False

    @model_validator(mode="after")
    def current_within_target(self):
        if self.target_value is not None and self.current_value > self.target_value:
            raise ValueError("Current progress cannot exceed the goal target.")
        return self


class LearningGoalUpdate(PatchModel):
    non_nullable_fields = ("title", "category", "current_value", "unit", "is_completed")
    title: str | None = Field(default=None, min_length=2, max_length=180)
    description: str | None = Field(default=None, max_length=2000)
    category: Literal["academic", "skill", "project", "career", "learning"] | None = None
    target_value: float | None = Field(default=None, gt=0, le=100000)
    current_value: float | None = Field(default=None, ge=0, le=100000)
    unit: str | None = Field(default=None, min_length=1, max_length=40)
    due_date: date | None = None
    is_completed: bool | None = None


class LearningGoalOut(ORMModel):
    id: int
    student_id: int
    title: str
    description: str | None
    category: str
    target_value: float | None
    current_value: float
    unit: str
    due_date: date | None
    is_completed: bool
    created_at: datetime
    updated_at: datetime


class InterviewSessionCreate(BaseModel):
    target_role: str = Field(min_length=1, max_length=140)
    career_role_id: int | None = None
    questions: list[str] = Field(default_factory=list, max_length=50)
    interview_type: Literal["technical", "behavioral", "mixed"] = "technical"
    difficulty: Literal["beginner", "intermediate", "advanced"] = "intermediate"
    duration_minutes: Literal[10, 20, 30] = 20
    answer_mode: Literal["text", "voice", "both"] = "text"
    interview_mode: Literal["text", "voice", "in_person"] = "text"
    focus_area: str | None = Field(default=None, max_length=120)

    @field_validator("target_role")
    @classmethod
    def trim_target_role(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Target role cannot be blank.")
        return value

    @field_validator("questions")
    @classmethod
    def trim_questions(cls, values: list[str]) -> list[str]:
        questions = [question.strip() for question in values]
        if any(not question for question in questions):
            raise ValueError("Interview questions cannot be blank.")
        return questions


class InterviewAnswerInput(BaseModel):
    question_index: int = Field(ge=0)
    answer: str = Field(min_length=1, max_length=10000)

    @field_validator("answer")
    @classmethod
    def trim_answer(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Answer cannot be blank.")
        return value


class InterviewRubricScores(BaseModel):
    relevance: int = Field(ge=0, le=10)
    clarity: int = Field(ge=0, le=10)
    structure: int = Field(ge=0, le=10)
    completeness: int = Field(ge=0, le=10)


class InterviewAnswerEvaluation(BaseModel):
    score: int = Field(ge=0, le=10)
    correctness: Literal["correct", "partially_correct", "incorrect", "not_applicable"]
    technical_accuracy: str = Field(max_length=1200)
    explanation_of_mistakes: list[str] = Field(default_factory=list, max_length=12)
    missing_concepts: list[str] = Field(default_factory=list, max_length=12)
    suggested_improvements: list[str] = Field(default_factory=list, max_length=12)
    improved_sample_answer: str = Field(min_length=10, max_length=3000)
    relevant_skills: list[str] = Field(default_factory=list, max_length=12)
    behavioral_rubric: InterviewRubricScores | None = None
    overall_feedback: str = Field(min_length=5, max_length=1200)

    @model_validator(mode="after")
    def validate_evaluation_type(self):
        if self.correctness == "not_applicable" and self.behavioral_rubric is None:
            raise ValueError("Behavioral evaluations require rubric scores.")
        if self.correctness != "not_applicable" and self.behavioral_rubric is not None:
            raise ValueError("Technical evaluations cannot include behavioral rubric scores.")
        return self


class InterviewEvaluationOut(BaseModel):
    session_id: int
    question_index: int
    question: str
    evaluation: InterviewAnswerEvaluation
    source: Literal["gemini"] = "gemini"
    disclaimer: str = "Practice feedback only; this is not an official hiring assessment."


class InterviewFollowUpRequest(BaseModel):
    question_index: int = Field(ge=0)
    answer: str = Field(min_length=1, max_length=10000)

    @field_validator("answer")
    @classmethod
    def trim_follow_up_answer(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Answer cannot be blank.")
        return value


class InterviewFollowUp(BaseModel):
    question: str = Field(min_length=10, max_length=600)
    category: Literal["technical", "behavioral"]
    difficulty: Literal["beginner", "intermediate", "advanced"]
    related_skill: str | None = Field(default=None, max_length=120)
    based_on_question_index: int = Field(ge=0)


class InterviewFollowUpOut(BaseModel):
    session_id: int
    question_index: int
    follow_up: InterviewFollowUp
    source: Literal["gemini"] = "gemini"


class InterviewSessionSummary(BaseModel):
    session_id: int
    total_questions: int
    answered_questions: int
    evaluated_questions: int
    average_score: float | None
    strong_answers: list[int]
    weak_answers: list[int]
    skills_to_improve: list[str]
    overall_feedback: str | None
    recommended_next_practice_areas: list[str]
    source: Literal["saved_evaluations", "not_evaluated"]


class InterviewSessionOut(ORMModel):
    id: int
    student_id: int
    career_role_id: int | None
    target_role: str
    interview_type: str
    difficulty: str
    questions: list[str]
    answers: list[dict[str, Any]]
    feedback: dict[str, Any] | None
    created_at: datetime
    updated_at: datetime
