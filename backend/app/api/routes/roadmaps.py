"""Validated recommendation-plan and roadmap-task persistence."""

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_accessible_role, get_current_student
from app.db.session import get_db
from app.models.entities import ProgressRecord, RecommendationPlan, RoadmapTask, Student
from app.schemas.entities import (
    GeneratedRoadmap,
    PlanContent,
    RecommendationPlanCreate,
    RecommendationPlanOut,
    RecommendationPlanUpdate,
    RoadmapTaskCreate,
    RoadmapTaskOut,
    RoadmapTaskUpdate,
)
from app.services.ai_workflows import generate_roadmap
from app.services.demo_workflows import build_demo_roadmap
from app.services.gemini import GeminiServiceError
from app.services.rate_limit import check_ai_rate_limit
from app.services.student_context import build_student_context, resolve_target_role

router = APIRouter(prefix="/roadmaps", tags=["roadmaps"])


def owned_plan(db: Session, plan_id: int, student_id: int) -> RecommendationPlan:
    plan = db.scalar(select(RecommendationPlan).where(
        RecommendationPlan.id == plan_id,
        RecommendationPlan.student_id == student_id,
    ))
    if plan is None:
        raise HTTPException(status_code=404, detail="Recommendation plan not found.")
    return plan


def owned_task(db: Session, task_id: int, student_id: int, plan_id: int | None = None) -> RoadmapTask:
    query = select(RoadmapTask).where(RoadmapTask.id == task_id, RoadmapTask.student_id == student_id)
    if plan_id is not None:
        query = query.where(RoadmapTask.plan_id == plan_id)
    task = db.scalar(query)
    if task is None:
        raise HTTPException(status_code=404, detail="Roadmap task not found.")
    return task


@router.post("/generate", response_model=RecommendationPlanOut, status_code=status.HTTP_201_CREATED)
async def generate_roadmap_endpoint(
    db: Session = Depends(get_db),
    student: Student = Depends(get_current_student),
):
    check_ai_rate_limit(student.id)
    if not student.career_goal:
        raise HTTPException(status_code=422, detail="Choose a career goal in Skill Gap Analysis before generating a roadmap.")
    role = resolve_target_role(db, student)
    if role is None:
        raise HTTPException(status_code=422, detail="Your saved career goal does not match an available role benchmark. Select a listed role first.")

    context = build_student_context(db, student, role)
    try:
        generated = await generate_roadmap(context)
    except GeminiServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.public_message) from None

    # These fields are canonicalized from database facts rather than trusted to the model.
    actual_gaps = [
        item["skill"] for item in context["career_role"]["skill_gaps"]
        if item["missing_assessment"] or (item["gap"] is not None and item["gap"] > 0)
    ]
    generated.overview.career_goal = role.name
    generated.overview.current_skill_level = student.current_skill_level
    generated.overview.current_strengths = [
        item["name"] for item in context["skills"] if item["proficiency"] >= 4
    ]
    generated.overview.main_skill_gaps = actual_gaps
    generated.overview.missing_information = context["missing_information"]
    valid_priority_names = {
        item["skill"].casefold() for item in context["career_role"]["requirements"]
    } | {item["name"].casefold() for item in context["skills"]}
    generated.priority_skills = [
        skill for skill in generated.priority_skills if skill.casefold() in valid_priority_names
    ]
    if not generated.priority_skills:
        generated.priority_skills = actual_gaps[:8]

    plan_content = PlanContent(
        priority_skills=generated.priority_skills,
        weekly_goals=generated.weekly_goals,
        recommended_projects=[item.title for item in generated.project_recommendations],
        learning_resources=generated.learning_resources,
        milestones=generated.milestones,
        overview=generated.overview,
        project_recommendations=generated.project_recommendations,
        final_readiness_recommendations=generated.final_readiness_recommendations,
        recommendations=generated.recommendations,
    )
    plan = RecommendationPlan(
        student_id=student.id,
        target_role_id=role.id,
        title=generated.title,
        content=plan_content.model_dump(mode="json"),
        source="gemini",
    )
    try:
        db.add(plan)
        db.flush()
        sort_order = 0
        for week in generated.weekly_goals:
            for objective in week.learning_objectives:
                details = [f"Week {week.week} objective: {objective}"]
                if week.topics_to_study:
                    details.append("Topics: " + ", ".join(week.topics_to_study))
                if week.practical_activities:
                    details.append("Practical activity: " + "; ".join(week.practical_activities))
                if week.expected_outcome:
                    details.append("Expected outcome: " + week.expected_outcome)
                db.add(RoadmapTask(
                    student_id=student.id,
                    plan_id=plan.id,
                    title=f"Week {week.week}: {objective}"[:180],
                    description="\n".join(details),
                    category="learning",
                    priority="medium",
                    sort_order=sort_order,
                ))
                sort_order += 1
        db.commit()
        db.refresh(plan)
    except Exception:
        db.rollback()
        raise
    return plan


@router.post("/generate-demo", response_model=RecommendationPlanOut, status_code=status.HTTP_201_CREATED)
def generate_demo_roadmap_endpoint(
    db: Session = Depends(get_db),
    student: Student = Depends(get_current_student),
):
    """Persist a clearly labeled rule-based fallback derived from this student's records."""
    if not student.career_goal:
        raise HTTPException(status_code=422, detail="Choose a career goal in Skill Gap Analysis before generating a roadmap.")
    role = resolve_target_role(db, student)
    if role is None:
        raise HTTPException(status_code=422, detail="Your saved career goal does not match an available role benchmark. Select a listed role first.")
    context = build_student_context(db, student, role)
    generated = build_demo_roadmap(context, role.name)
    generated.overview.career_goal = role.name
    generated.overview.current_skill_level = student.current_skill_level
    generated.overview.current_strengths = [
        item["name"] for item in context["skills"] if item["proficiency"] >= 4
    ]
    generated.overview.main_skill_gaps = [
        item["skill"] for item in context["career_role"]["skill_gaps"]
        if item["missing_assessment"] or (item["gap"] is not None and item["gap"] > 0)
    ]
    content = PlanContent(
        priority_skills=generated.priority_skills,
        weekly_goals=generated.weekly_goals,
        recommended_projects=[project.title for project in generated.project_recommendations],
        learning_resources=generated.learning_resources,
        milestones=generated.milestones,
        overview=generated.overview,
        project_recommendations=generated.project_recommendations,
        final_readiness_recommendations=generated.final_readiness_recommendations,
        recommendations=generated.recommendations,
    )
    plan = RecommendationPlan(
        student_id=student.id,
        target_role_id=role.id,
        title=generated.title,
        content=content.model_dump(mode="json"),
        source="demo",
    )
    try:
        db.add(plan)
        db.flush()
        sort_order = 0
        for week in generated.weekly_goals:
            for objective in week.learning_objectives:
                db.add(RoadmapTask(
                    student_id=student.id,
                    plan_id=plan.id,
                    title=f"Week {week.week}: {objective}"[:180],
                    description=f"Topics: {', '.join(week.topics_to_study)}\nExpected outcome: {week.expected_outcome}",
                    category="learning",
                    priority="medium",
                    sort_order=sort_order,
                ))
                sort_order += 1
        db.commit()
        db.refresh(plan)
    except Exception:
        db.rollback()
        raise
    return plan


@router.get("", response_model=list[RecommendationPlanOut])
def list_plans(db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    return list(db.scalars(select(RecommendationPlan).where(RecommendationPlan.student_id == student.id).order_by(RecommendationPlan.created_at.desc())))


@router.post("", response_model=RecommendationPlanOut, status_code=status.HTTP_201_CREATED)
def create_plan(payload: RecommendationPlanCreate, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    if payload.target_role_id is not None:
        get_accessible_role(db, payload.target_role_id, student.id)
    plan = RecommendationPlan(
        student_id=student.id,
        target_role_id=payload.target_role_id,
        title=payload.title,
        content=payload.content.model_dump(),
        source="manual",
    )
    db.add(plan)
    db.commit()
    db.refresh(plan)
    return plan


@router.get("/tasks", response_model=list[RoadmapTaskOut])
def list_all_tasks(db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    return list(db.scalars(select(RoadmapTask).where(RoadmapTask.student_id == student.id).order_by(RoadmapTask.due_date, RoadmapTask.sort_order)))


@router.get("/{plan_id}", response_model=RecommendationPlanOut)
def read_plan(plan_id: int, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    return owned_plan(db, plan_id, student.id)


@router.patch("/{plan_id}", response_model=RecommendationPlanOut)
def update_plan(plan_id: int, payload: RecommendationPlanUpdate, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    plan = owned_plan(db, plan_id, student.id)
    changes = payload.model_dump(exclude_unset=True)
    if "target_role_id" in changes and changes["target_role_id"] is not None:
        get_accessible_role(db, changes["target_role_id"], student.id)
    if "content" in changes and changes["content"] is not None:
        changes["content"] = changes["content"].model_dump()
    for key, value in changes.items():
        setattr(plan, key, value)
    db.commit()
    db.refresh(plan)
    return plan


@router.delete("/{plan_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_plan(plan_id: int, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    plan = owned_plan(db, plan_id, student.id)
    db.delete(plan)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/{plan_id}/tasks", response_model=list[RoadmapTaskOut])
def list_plan_tasks(plan_id: int, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    owned_plan(db, plan_id, student.id)
    return list(db.scalars(select(RoadmapTask).where(
        RoadmapTask.plan_id == plan_id,
        RoadmapTask.student_id == student.id,
    ).order_by(RoadmapTask.due_date, RoadmapTask.sort_order)))


@router.post("/{plan_id}/tasks", response_model=RoadmapTaskOut, status_code=status.HTTP_201_CREATED)
def create_task(plan_id: int, payload: RoadmapTaskCreate, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    owned_plan(db, plan_id, student.id)
    task = RoadmapTask(student_id=student.id, plan_id=plan_id, **payload.model_dump())
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


@router.get("/{plan_id}/tasks/{task_id}", response_model=RoadmapTaskOut)
def read_task(plan_id: int, task_id: int, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    owned_plan(db, plan_id, student.id)
    return owned_task(db, task_id, student.id, plan_id)


@router.patch("/{plan_id}/tasks/{task_id}", response_model=RoadmapTaskOut)
def update_task(plan_id: int, task_id: int, payload: RoadmapTaskUpdate, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    owned_plan(db, plan_id, student.id)
    task = owned_task(db, task_id, student.id, plan_id)
    changes = payload.model_dump(exclude_unset=True)
    previous_completed = task.is_completed
    for key, value in changes.items():
        setattr(task, key, value)
    if "is_completed" in changes and task.is_completed != previous_completed:
        db.add(ProgressRecord(
            student_id=student.id,
            roadmap_task_id=task.id,
            record_type="roadmap_task_completed" if task.is_completed else "roadmap_task_reopened",
            previous_value=1.0 if previous_completed else 0.0,
            current_value=1.0 if task.is_completed else 0.0,
            details={"task_title": task.title},
        ))
    db.commit()
    db.refresh(task)
    return task


@router.delete("/{plan_id}/tasks/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(plan_id: int, task_id: int, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    owned_plan(db, plan_id, student.id)
    task = owned_task(db, task_id, student.id, plan_id)
    db.delete(task)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
