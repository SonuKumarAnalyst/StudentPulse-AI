"""Registration, login, logout, and current-user endpoints."""

from datetime import datetime, timezone

import jwt
from fastapi import APIRouter, Depends, HTTPException, Response, status
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import bearer_scheme, get_current_student
from app.core.config import settings
from app.core.security import JWT_ALGORITHM, create_access_token, hash_password, verify_password
from app.db.session import get_db
from app.models.entities import RevokedToken, Student
from app.schemas.entities import LoginRequest, StudentCreate, StudentOut, TokenOut

router = APIRouter(prefix="/auth", tags=["authentication"])


@router.post("/register", response_model=TokenOut, status_code=status.HTTP_201_CREATED)
def register(payload: StudentCreate, db: Session = Depends(get_db)):
    existing = db.scalar(select(Student).where(Student.email == payload.email))
    if existing:
        raise HTTPException(status_code=409, detail="An account with this email already exists.")
    values = payload.model_dump(exclude={"password"})
    student = Student(**values, password_hash=hash_password(payload.password))
    db.add(student)
    db.commit()
    db.refresh(student)
    return TokenOut(access_token=create_access_token(student.id), student=student)


@router.post("/login", response_model=TokenOut)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    student = db.scalar(select(Student).where(Student.email == payload.email))
    if student is None or not verify_password(payload.password, student.password_hash):
        raise HTTPException(status_code=401, detail="Email or password is incorrect.", headers={"WWW-Authenticate": "Bearer"})
    return TokenOut(access_token=create_access_token(student.id), student=student)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
    student: Student = Depends(get_current_student),
) -> Response:
    """Revoke this JWT so it cannot be reused after logout."""
    if credentials is None:
        raise HTTPException(status_code=401, detail="A valid bearer access token is required.")
    payload = jwt.decode(credentials.credentials, settings.jwt_secret_key, algorithms=[JWT_ALGORITHM])
    expires_at = datetime.fromtimestamp(payload["exp"], tz=timezone.utc)
    db.add(RevokedToken(student_id=student.id, token_jti=payload["jti"], expires_at=expires_at))
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/me", response_model=StudentOut)
def current_user(student: Student = Depends(get_current_student)):
    return student
