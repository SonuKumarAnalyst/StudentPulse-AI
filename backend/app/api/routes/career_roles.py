"""Shared role templates and student-owned editable role benchmarks."""

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.api.deps import get_accessible_role, get_current_student
from app.db.session import get_db
from app.models.entities import CareerRole, RoleSkillRequirement, Student
from app.schemas.entities import CareerRoleCreate, CareerRoleOut, CareerRoleUpdate, RoleRequirementInput, RoleRequirementOut

router = APIRouter(prefix="/career-roles", tags=["career roles"])


def owned_role(db: Session, role_id: int, student_id: int) -> CareerRole:
    role = get_accessible_role(db, role_id, student_id)
    if role.is_template:
        raise HTTPException(status_code=403, detail="Shared role templates are read-only. Create a personal role to edit its benchmark.")
    return role


@router.get("", response_model=list[CareerRoleOut])
def list_roles(db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    query = select(CareerRole).where(or_(CareerRole.is_template.is_(True), CareerRole.owner_student_id == student.id))
    return list(db.scalars(query.order_by(CareerRole.is_template.desc(), CareerRole.name)).unique())


@router.post("", response_model=CareerRoleOut, status_code=status.HTTP_201_CREATED)
def create_role(payload: CareerRoleCreate, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    if db.scalar(select(CareerRole.id).where(
        func.lower(CareerRole.name) == payload.name.lower(),
        or_(CareerRole.is_template.is_(True), CareerRole.owner_student_id == student.id),
    )) is not None:
        raise HTTPException(status_code=409, detail="An accessible role already uses this name.")
    role = CareerRole(
        owner_student_id=student.id,
        name=payload.name.strip(),
        description=payload.description,
        benchmark_note=payload.benchmark_note,
        is_template=False,
        requirements=[RoleSkillRequirement(**item.model_dump()) for item in payload.requirements],
    )
    db.add(role)
    db.commit()
    db.refresh(role)
    return role


@router.get("/{role_id}", response_model=CareerRoleOut)
def read_role(role_id: int, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    return get_accessible_role(db, role_id, student.id)


@router.patch("/{role_id}", response_model=CareerRoleOut)
def update_role(role_id: int, payload: CareerRoleUpdate, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    role = owned_role(db, role_id, student.id)
    if payload.name and db.scalar(select(CareerRole.id).where(
        CareerRole.id != role.id,
        func.lower(CareerRole.name) == payload.name.lower(),
        or_(CareerRole.is_template.is_(True), CareerRole.owner_student_id == student.id),
    )) is not None:
        raise HTTPException(status_code=409, detail="An accessible role already uses this name.")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(role, key, value.strip() if key == "name" and value else value)
    db.commit()
    db.refresh(role)
    return role


@router.delete("/{role_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_role(role_id: int, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    role = owned_role(db, role_id, student.id)
    db.delete(role)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/{role_id}/requirements", response_model=list[RoleRequirementOut])
def list_requirements(role_id: int, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    role = get_accessible_role(db, role_id, student.id)
    return list(db.scalars(select(RoleSkillRequirement).where(RoleSkillRequirement.role_id == role.id).order_by(RoleSkillRequirement.skill_name)))


@router.post("/{role_id}/requirements", response_model=RoleRequirementOut, status_code=status.HTTP_201_CREATED)
def add_requirement(role_id: int, payload: RoleRequirementInput, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    role = owned_role(db, role_id, student.id)
    item = RoleSkillRequirement(role_id=role.id, **payload.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.patch("/requirements/{requirement_id}", response_model=RoleRequirementOut)
def update_requirement(requirement_id: int, payload: RoleRequirementInput, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    item = db.scalar(select(RoleSkillRequirement).join(CareerRole).where(
        RoleSkillRequirement.id == requirement_id,
        CareerRole.owner_student_id == student.id,
        CareerRole.is_template.is_(False),
    ))
    if item is None:
        raise HTTPException(status_code=404, detail="Personal role requirement not found.")
    item.skill_name = payload.skill_name
    item.required_proficiency = payload.required_proficiency
    db.commit()
    db.refresh(item)
    return item


@router.delete("/requirements/{requirement_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_requirement(requirement_id: int, db: Session = Depends(get_db), student: Student = Depends(get_current_student)):
    item = db.scalar(select(RoleSkillRequirement).join(CareerRole).where(
        RoleSkillRequirement.id == requirement_id,
        CareerRole.owner_student_id == student.id,
        CareerRole.is_template.is_(False),
    ))
    if item is None:
        raise HTTPException(status_code=404, detail="Personal role requirement not found.")
    db.delete(item)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
