"""Authenticated AI analysis and saved recommendation endpoints."""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_student
from app.db.session import get_db
from app.models.entities import RecommendationPlan, Student
from app.schemas.entities import AIAnalysisOut, AIRecommendationsOut, PlanContent
from app.services.ai_workflows import analyze_student
from app.services.gemini import GeminiServiceError
from app.services.rate_limit import check_ai_rate_limit
from app.services.student_context import build_student_context, resolve_target_role

router = APIRouter(prefix="/ai", tags=["AI student support"])


@router.post("/analyze", response_model=AIAnalysisOut)
async def create_student_analysis(
    db: Session = Depends(get_db),
    student: Student = Depends(get_current_student),
):
    check_ai_rate_limit(student.id)
    role = resolve_target_role(db, student)
    context = build_student_context(db, student, role)
    try:
        analysis = await analyze_student(context)
    except GeminiServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.public_message) from None
    # Missing profile fields come from the database, so the model cannot omit them.
    analysis.missing_information = context["missing_information"]

    basis = []
    profile = context["student_profile"]
    if any((profile["degree"], profile["course"], profile["semester"], profile["career_goal"])):
        basis.append("Saved education and career-profile fields")
    if context["academic_performance"]["subjects"]:
        basis.append("Saved subject assessments and marks")
    if context["skills"]:
        basis.append("Student self-assessed skill levels")
    if role is not None:
        basis.append("Selected career-role reference requirements")
    if context["projects"]:
        basis.append("Saved project records")
    if context["certifications"]:
        basis.append("Saved certification records")
    if context["interview_performance"]:
        basis.append("Saved interview sessions and answer evaluations")
    if context["roadmap_progress"]["task_count"]:
        basis.append("Saved roadmap task completion")
    return AIAnalysisOut(analysis=analysis, data_basis=basis, generated_at=datetime.now(timezone.utc))


@router.get("/recommendations", response_model=AIRecommendationsOut)
def list_ai_recommendations(
    plan_id: int | None = Query(default=None, ge=1),
    db: Session = Depends(get_db),
    student: Student = Depends(get_current_student),
):
    if plan_id is not None:
        plan = db.scalar(select(RecommendationPlan).where(
            RecommendationPlan.id == plan_id,
            RecommendationPlan.student_id == student.id,
        ))
        if plan is None:
            raise HTTPException(status_code=404, detail="Recommendation plan not found.")
        if plan.source not in ("gemini", "demo"):
            return AIRecommendationsOut(plan_id=plan.id, plan_title=plan.title, recommendations=[])
    else:
        plan = db.scalar(select(RecommendationPlan).where(
            RecommendationPlan.student_id == student.id,
            RecommendationPlan.source == "gemini",
        ).order_by(RecommendationPlan.created_at.desc()))
        if plan is None:
            return AIRecommendationsOut()

    try:
        content = PlanContent.model_validate(plan.content)
    except Exception:
        raise HTTPException(status_code=500, detail="Saved recommendation data could not be read.") from None
    return AIRecommendationsOut(
        plan_id=plan.id,
        plan_title=plan.title,
        source=plan.source,
        recommendations=content.recommendations,
    )
