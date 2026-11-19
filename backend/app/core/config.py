"""Environment-backed application settings."""

from pathlib import Path
import secrets

from pydantic import Field, SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]
DEFAULT_DATABASE_URL = f"sqlite:///{(BACKEND_DIR / 'studentpulse.db').as_posix()}"


class Settings(BaseSettings):
    database_url: str = DEFAULT_DATABASE_URL
    jwt_secret_key: str = Field(default_factory=lambda: secrets.token_urlsafe(48), min_length=32)
    access_token_expire_minutes: int = Field(default=30, ge=1, le=10080)
    frontend_origin: str = "http://localhost:5173"
    gemini_api_key: SecretStr | None = None
    gemini_model: str = Field(default="gemini-3.5-flash-lite", min_length=3, max_length=120)
    gemini_timeout_seconds: int = Field(default=45, ge=5, le=120)
    ai_requests_per_minute: int = Field(default=20, ge=1, le=120)
    demo_student_email: str = "maya.demo@example.com"
    demo_student_password: str = Field(default_factory=lambda: secrets.token_urlsafe(32), min_length=10, max_length=128)
    readiness_weight_academic: int = Field(default=25, ge=0, le=100)
    readiness_weight_skills: int = Field(default=35, ge=0, le=100)
    readiness_weight_projects: int = Field(default=20, ge=0, le=100)
    readiness_weight_interviews: int = Field(default=10, ge=0, le=100)
    readiness_weight_learning: int = Field(default=10, ge=0, le=100)

    model_config = SettingsConfigDict(env_file=BACKEND_DIR / ".env", env_file_encoding="utf-8", extra="ignore")

    @model_validator(mode="after")
    def readiness_weights_have_positive_total(self):
        weights = (
            self.readiness_weight_academic,
            self.readiness_weight_skills,
            self.readiness_weight_projects,
            self.readiness_weight_interviews,
            self.readiness_weight_learning,
        )
        if sum(weights) <= 0:
            raise ValueError("At least one readiness score weight must be greater than zero.")
        return self


settings = Settings()
