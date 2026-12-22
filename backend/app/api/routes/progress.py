"""Read-only progress history and computed progress summaries."""

from collections import defaultdict

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_student
from app.db.session import get_db
from app.models.entities import (
    AcademicRecord, AcademicSubject, Certification, InterviewPracticeSession,
    LearningGoal, ProgressRecord, Project, RoadmapTask, Skill, Student,
)
from app.schemas.entities import LearningGoalCreate, LearningGoalOut, LearningGoalUpdate, ProgressRecordOut

router = APIRouter(prefix="/progress", tags=["progress"])


@router.get("", response_model=list[ProgressRecordOut])
def list_progress(db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    return list(db.scalars(select(ProgressRecord).where(
        ProgressRecord.student_id == student.id,
    ).order_by(ProgressRecord.recorded_at.desc())))


@router.get("/summary")
def progress_summary(db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    tasks = list(db.scalars(select(RoadmapTask).where(RoadmapTask.student_id == student.id)))
    records = list(db.scalars(select(ProgressRecord).where(
        ProgressRecord.student_id == student.id,
        ProgressRecord.record_type == "skill_assessment",
        ProgressRecord.skill_id.is_not(None),
    ).order_by(ProgressRecord.recorded_at)))
    skills = {skill.id: skill.name for skill in db.scalars(select(Skill).where(Skill.student_id == student.id))}
    projects = list(db.scalars(select(Project).where(Project.student_id == student.id)))
    certifications = list(db.scalars(select(Certification).where(Certification.student_id == student.id)))
    interviews = list(db.scalars(select(InterviewPracticeSession).where(
        InterviewPracticeSession.student_id == student.id,
    ).order_by(InterviewPracticeSession.created_at)))
    goals = list(db.scalars(select(LearningGoal).where(LearningGoal.student_id == student.id)))
    subjects = {subject.id: subject.name for subject in db.scalars(select(AcademicSubject).where(AcademicSubject.student_id == student.id))}
    academic_records = list(db.scalars(select(AcademicRecord).where(
        AcademicRecord.student_id == student.id,
    ).order_by(AcademicRecord.assessment_date, AcademicRecord.created_at)))
    history = defaultdict(list)
    for record in records:
        if record.skill_id in skills:
            history[record.skill_id].append({
                "recorded_at": record.recorded_at,
                "proficiency": record.current_value,
            })
    skill_changes = [
        {
            "skill_id": skill_id,
            "skill": skills[skill_id],
            "initial_proficiency": values[0]["proficiency"],
            "latest_proficiency": values[-1]["proficiency"],
            "assessments": len(values),
            "history": values,
        }
        for skill_id, values in history.items()
    ]
    completed = sum(task.is_completed for task in tasks)
    interview_trend = []
    interview_scores = []
    for session in interviews:
        evaluations = (session.feedback or {}).get("evaluations", [])
        values = [row.get("evaluation", {}).get("score") for row in evaluations]
        values = [float(value) for value in values if isinstance(value, (int, float))]
        if values:
            average = round(sum(values) / len(values), 1)
            interview_scores.append(average)
            interview_trend.append({"date": session.updated_at, "role": session.target_role, "average_score": average})

    activity = []
    for record in academic_records:
        activity.append({"type": "academic", "label": f"Assessment saved: {record.assessment_name}", "created_at": record.updated_at})
    for progress_record in records:
        if progress_record.record_type == "skill_assessment" and progress_record.skill_id in skills:
            activity.append({"type": "skill", "label": f"Skill assessed: {skills[progress_record.skill_id]}", "created_at": progress_record.recorded_at})
    for task in tasks:
        if task.is_completed:
            activity.append({"type": "roadmap", "label": f"Roadmap task completed: {task.title}", "created_at": task.updated_at})
    for project in projects:
        activity.append({"type": "project", "label": f"Project {project.status.replace('_', ' ')}: {project.title}", "created_at": project.updated_at})
    for certificate in certifications:
        activity.append({"type": "certification", "label": f"Certification added: {certificate.title}", "created_at": certificate.updated_at})
    for session in interviews:
        activity.append({"type": "interview", "label": f"Interview practice: {session.target_role}", "created_at": session.updated_at})
    for goal in goals:
        activity.append({"type": "goal", "label": f"Learning goal saved: {goal.title}", "created_at": goal.updated_at})
    activity.sort(key=lambda item: item["created_at"], reverse=True)

    skill_improvements = [item for item in skill_changes if item["latest_proficiency"] > item["initial_proficiency"]]
    return {
        "roadmap_task_count": len(tasks),
        "completed_task_count": completed,
        "pending_task_count": len(tasks) - completed,
        "roadmap_completion_percentage": round(completed / len(tasks) * 100, 2) if tasks else None,
        "skill_progress": skill_changes,
        "skills_improved": skill_improvements,
        "project_counts": {
            "total": len(projects),
            "planned": sum(item.status == "planned" for item in projects),
            "in_progress": sum(item.status == "in_progress" for item in projects),
            "completed": sum(item.status == "completed" for item in projects),
        },
        "certifications_earned": len(certifications),
        "interview_summary": {
            "session_count": len(interviews),
            "evaluated_session_count": len(interview_trend),
            "average_score": round(sum(interview_scores) / len(interview_scores), 1) if interview_scores else None,
            "trend": interview_trend,
        },
        "academic_trend": [
            {
                "date": record.assessment_date or record.created_at,
                "assessment": record.assessment_name,
                "subject": subjects.get(record.subject_id, "Subject"),
                "percentage": record.percentage,
            }
            for record in academic_records
        ],
        "recent_activity": activity[:20],
    }


def owned_goal(db: Session, goal_id: int, student_id: int) -> LearningGoal:
    goal = db.scalar(select(LearningGoal).where(
        LearningGoal.id == goal_id,
        LearningGoal.student_id == student_id,
    ))
    if goal is None:
        raise HTTPException(status_code=404, detail="Learning goal not found.")
    return goal


@router.get("/goals", response_model=list[LearningGoalOut])
def list_goals(db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    return list(db.scalars(select(LearningGoal).where(
        LearningGoal.student_id == student.id,
    ).order_by(LearningGoal.due_date, LearningGoal.created_at.desc())))


@router.post("/goals", response_model=LearningGoalOut, status_code=status.HTTP_201_CREATED)
def create_goal(payload: LearningGoalCreate, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    goal = LearningGoal(student_id=student.id, **payload.model_dump())
    if goal.target_value is not None and goal.current_value >= goal.target_value:
        goal.is_completed = True
    db.add(goal)
    db.commit()
    db.refresh(goal)
    return goal


@router.patch("/goals/{goal_id}", response_model=LearningGoalOut)
def update_goal(goal_id: int, payload: LearningGoalUpdate, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    goal = owned_goal(db, goal_id, student.id)
    changes = payload.model_dump(exclude_unset=True)
    for key, value in changes.items():
        setattr(goal, key, value)
    if goal.target_value is not None and goal.current_value > goal.target_value:
        raise HTTPException(status_code=422, detail="Current progress cannot exceed the goal target.")
    if goal.target_value is not None and "is_completed" not in changes and ("current_value" in changes or "target_value" in changes):
        goal.is_completed = goal.current_value >= goal.target_value
    db.commit()
    db.refresh(goal)
    return goal


@router.delete("/goals/{goal_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_goal(goal_id: int, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    goal = owned_goal(db, goal_id, student.id)
    db.delete(goal)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
