"""Shared database and authenticated-student dependencies."""

from collections.abc import Generator

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import JWT_ALGORITHM
from app.db.session import get_db
from app.models.entities import CareerRole, RevokedToken, Student

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_student(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> Student:
    unauthorized = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="A valid bearer access token is required.",
        headers={"WWW-Authenticate": "Bearer"},
    )
    if credentials is None:
        raise unauthorized
    try:
        payload = jwt.decode(credentials.credentials, settings.jwt_secret_key, algorithms=[JWT_ALGORITHM])
        student_id = int(payload.get("sub", ""))
        token_jti = payload.get("jti")
        if not isinstance(token_jti, str) or not token_jti:
            raise unauthorized
    except (jwt.InvalidTokenError, TypeError, ValueError):
        raise unauthorized from None
    if db.scalar(select(RevokedToken.id).where(RevokedToken.token_jti == token_jti)) is not None:
        raise unauthorized
    student = db.get(Student, student_id)
    if student is None:
        raise unauthorized
    return student


def get_accessible_role(db: Session, role_id: int, student_id: int) -> CareerRole:
    role = db.get(CareerRole, role_id)
    if role is None or (not role.is_template and role.owner_student_id != student_id):
        raise HTTPException(status_code=404, detail="Career role not found.")
    return role
