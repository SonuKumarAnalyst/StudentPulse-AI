"""Skill assessments and role-based gap analysis."""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_accessible_role, get_current_student
from app.db.session import get_db
from app.models.entities import ProgressRecord, Skill, Student
from app.schemas.entities import SkillCreate, SkillOut, SkillUpdate

router = APIRouter(tags=["skills"])


@router.get("/skills", response_model=list[SkillOut])
def list_skills(db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    return list(db.scalars(select(Skill).where(Skill.student_id == student.id).order_by(Skill.category, Skill.name)))


@router.post("/skills", response_model=SkillOut, status_code=status.HTTP_201_CREATED)
def create_skill(payload: SkillCreate, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    skill = Skill(student_id=student.id, **payload.model_dump())
    db.add(skill)
    db.flush()
    db.add(ProgressRecord(
        student_id=student.id,
        skill_id=skill.id,
        record_type="skill_assessment",
        current_value=skill.proficiency,
        details={"source": "student_assessment"},
    ))
    db.commit()
    db.refresh(skill)
    return skill


@router.get("/skills/{skill_id}", response_model=SkillOut)
def read_skill(skill_id: int, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    skill = db.scalar(select(Skill).where(Skill.id == skill_id, Skill.student_id == student.id))
    if skill is None:
        raise HTTPException(status_code=404, detail="Skill not found.")
    return skill


@router.patch("/skills/{skill_id}", response_model=SkillOut)
def update_skill(skill_id: int, payload: SkillUpdate, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    skill = db.scalar(select(Skill).where(Skill.id == skill_id, Skill.student_id == student.id))
    if skill is None:
        raise HTTPException(status_code=404, detail="Skill not found.")
    changes = payload.model_dump(exclude_unset=True)
    old_level = skill.proficiency
    for key, value in changes.items():
        setattr(skill, key, value)
    if skill.proficiency != old_level:
        skill.assessed_at = datetime.now(timezone.utc)
        db.add(ProgressRecord(
            student_id=student.id,
            skill_id=skill.id,
            record_type="skill_assessment",
            previous_value=old_level,
            current_value=skill.proficiency,
            details={"source": "student_assessment"},
        ))
    db.commit()
    db.refresh(skill)
    return skill


@router.delete("/skills/{skill_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_skill(skill_id: int, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    skill = db.scalar(select(Skill).where(Skill.id == skill_id, Skill.student_id == student.id))
    if skill is None:
        raise HTTPException(status_code=404, detail="Skill not found.")
    db.delete(skill)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/skill-gaps")
def skill_gap_analysis(
    role_id: int,
    db: Session = Depends(get_db),
    student: Student = Depends(get_current_student),
):
    role = get_accessible_role(db, role_id, student.id)
    skills = list(db.scalars(select(Skill).where(Skill.student_id == student.id)))
    skill_lookup = {skill.name.casefold(): skill for skill in skills}
    gaps = []
    aligned_scores = []
    for requirement in sorted(role.requirements, key=lambda item: item.skill_name.casefold()):
        skill = skill_lookup.get(requirement.skill_name.casefold())
        current = skill.proficiency if skill else None
        if current is not None:
            aligned_scores.append(min(current / requirement.required_proficiency, 1.0) * 100)
        gaps.append({
            "skill": requirement.skill_name,
            "current_proficiency": current,
            "required_proficiency": requirement.required_proficiency,
            "gap": max(requirement.required_proficiency - current, 0) if current is not None else None,
            "missing_assessment": skill is None,
        })
    return {
        "role_id": role.id,
        "role_name": role.name,
        "benchmark_note": role.benchmark_note,
        "assessed_requirements": len(aligned_scores),
        "unassessed_requirements": len(gaps) - len(aligned_scores),
        "skill_alignment_percentage": round(sum(aligned_scores) / len(aligned_scores), 2) if aligned_scores else None,
        "gaps": gaps,
    }
