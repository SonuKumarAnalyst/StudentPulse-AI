"""AI question generation and interview-practice session persistence."""

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_accessible_role, get_current_student
from app.db.session import get_db
from app.models.entities import InterviewPracticeSession, Student
from app.schemas.entities import (
    InterviewAnswerInput,
    InterviewEvaluationOut,
    InterviewQuestionGenerationOut,
    InterviewQuestionRequest,
    InterviewSessionCreate,
    InterviewSessionOut,
    InterviewSessionSummary,
)
from app.services.ai_workflows import evaluate_interview_answer, generate_interview_questions
from app.services.gemini import GeminiServiceError
from app.services.rate_limit import check_ai_rate_limit
from app.services.student_context import build_student_context, resolve_target_role

router = APIRouter(prefix="/interviews", tags=["interview preparation"])


def owned_session(db: Session, session_id: int, student_id: int) -> InterviewPracticeSession:
    session = db.scalar(select(InterviewPracticeSession).where(
        InterviewPracticeSession.id == session_id,
        InterviewPracticeSession.student_id == student_id,
    ))
    if session is None:
        raise HTTPException(status_code=404, detail="Interview session not found.")
    return session


@router.post("/questions", response_model=InterviewQuestionGenerationOut, status_code=status.HTTP_201_CREATED)
async def generate_questions(
    payload: InterviewQuestionRequest,
    db: Session = Depends(get_db),
    student: Student = Depends(get_current_student),
):
    check_ai_rate_limit(student.id)
    role = resolve_target_role(db, student, payload.career_role_id)
    if role is None:
        raise HTTPException(status_code=422, detail="Select a career role with an available role benchmark first.")
    context = build_student_context(db, student, role)
    try:
        generated = await generate_interview_questions(
            context,
            role.name,
            payload.interview_type,
            payload.difficulty,
            payload.question_count,
        )
    except GeminiServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.public_message) from None

    session = InterviewPracticeSession(
        student_id=student.id,
        career_role_id=role.id,
        target_role=role.name,
        interview_type=payload.interview_type,
        difficulty=payload.difficulty,
        questions=[item.question for item in generated.questions],
        answers=[],
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return InterviewQuestionGenerationOut(
        session_id=session.id,
        career_role=role.name,
        interview_type=payload.interview_type,
        difficulty=payload.difficulty,
        questions=generated.questions,
    )


@router.get("/sessions", response_model=list[InterviewSessionOut])
def list_sessions(db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    return list(db.scalars(select(InterviewPracticeSession).where(
        InterviewPracticeSession.student_id == student.id,
    ).order_by(InterviewPracticeSession.created_at.desc())))


@router.post("/sessions", response_model=InterviewSessionOut, status_code=status.HTTP_201_CREATED)
def create_session(payload: InterviewSessionCreate, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    role = get_accessible_role(db, payload.career_role_id, student.id) if payload.career_role_id is not None else None
    session = InterviewPracticeSession(
        student_id=student.id,
        career_role_id=role.id if role else None,
        target_role=payload.target_role.strip(),
        interview_type="technical",
        difficulty="intermediate",
        questions=payload.questions,
        answers=[],
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


@router.get("/sessions/{session_id}", response_model=InterviewSessionOut)
def read_session(session_id: int, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    return owned_session(db, session_id, student.id)


@router.post("/sessions/{session_id}/answers", response_model=InterviewSessionOut)
def submit_answer(session_id: int, payload: InterviewAnswerInput, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    session = owned_session(db, session_id, student.id)
    if payload.question_index >= len(session.questions):
        raise HTTPException(status_code=422, detail="Question index is outside this interview session.")
    answers = list(session.answers)
    answer_entry = {"question_index": payload.question_index, "answer": payload.answer}
    existing_index = next((i for i, item in enumerate(answers) if item.get("question_index") == payload.question_index), None)
    if existing_index is None:
        answers.append(answer_entry)
    else:
        answers[existing_index] = answer_entry
    session.answers = answers
    feedback = dict(session.feedback or {})
    feedback["evaluations"] = [
        item for item in feedback.get("evaluations", [])
        if item.get("question_index") != payload.question_index
    ]
    session.feedback = feedback if feedback.get("evaluations") else None
    db.commit()
    db.refresh(session)
    return session


@router.post("/sessions/{session_id}/answers/evaluate", response_model=InterviewEvaluationOut)
async def evaluate_answer(
    session_id: int,
    payload: InterviewAnswerInput,
    db: Session = Depends(get_db),
    student: Student = Depends(get_current_student),
):
    check_ai_rate_limit(student.id)
    session = owned_session(db, session_id, student.id)
    if payload.question_index >= len(session.questions):
        raise HTTPException(status_code=422, detail="Question index is outside this interview session.")
    role = get_accessible_role(db, session.career_role_id, student.id) if session.career_role_id else None
    context = build_student_context(db, student, role)
    try:
        evaluation = await evaluate_interview_answer(
            context=context,
            question=session.questions[payload.question_index],
            answer=payload.answer,
            interview_type=session.interview_type,
            difficulty=session.difficulty,
        )
    except GeminiServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.public_message) from None

    answers = list(session.answers or [])
    answer_item = {"question_index": payload.question_index, "answer": payload.answer}
    existing = next((i for i, item in enumerate(answers) if item.get("question_index") == payload.question_index), None)
    if existing is None:
        answers.append(answer_item)
    else:
        answers[existing] = answer_item
    session.answers = answers
    feedback = dict(session.feedback or {})
    evaluations = [item for item in feedback.get("evaluations", []) if item.get("question_index") != payload.question_index]
    evaluations.append({"question_index": payload.question_index, "evaluation": evaluation.model_dump(mode="json")})
    evaluations.sort(key=lambda item: item["question_index"])
    feedback["evaluations"] = evaluations
    session.feedback = feedback
    db.commit()
    return InterviewEvaluationOut(
        session_id=session.id,
        question_index=payload.question_index,
        question=session.questions[payload.question_index],
        evaluation=evaluation,
    )


@router.get("/sessions/{session_id}/summary", response_model=InterviewSessionSummary)
def session_summary(session_id: int, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    session = owned_session(db, session_id, student.id)
    evaluations = (session.feedback or {}).get("evaluations", [])
    score_rows = [(item["question_index"], item.get("evaluation", {})) for item in evaluations]
    score_rows = [(index, data) for index, data in score_rows if isinstance(data.get("score"), (int, float))]
    values = [float(data["score"]) for _, data in score_rows]
    skills = sorted({
        skill for _, data in score_rows
        for skill in (data.get("relevant_skills", []) + data.get("missing_concepts", []))
    })
    average = round(sum(values) / len(values), 1) if values else None
    overall = (
        f"Across {len(values)} evaluated answer(s), your average score was {average}/10. "
        "Use the skill and concept list below to choose your next practice area."
        if values else None
    )
    return InterviewSessionSummary(
        session_id=session.id,
        total_questions=len(session.questions or []),
        answered_questions=len(session.answers or []),
        evaluated_questions=len(values),
        average_score=average,
        strong_answers=[index for index, data in score_rows if data["score"] >= 7],
        weak_answers=[index for index, data in score_rows if data["score"] < 5],
        skills_to_improve=skills,
        overall_feedback=overall,
        recommended_next_practice_areas=skills,
        source="saved_evaluations" if values else "not_evaluated",
    )


@router.delete("/sessions/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_session(session_id: int, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    session = owned_session(db, session_id, student.id)
    db.delete(session)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
