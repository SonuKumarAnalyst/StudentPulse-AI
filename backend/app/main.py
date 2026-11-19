"""FastAPI application entry point for StudentPulse AI."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.errors import register_error_handlers
from app.api.routes import (
    academics,
    ai,
    auth,
    career_roles,
    certifications,
    dashboard,
    interviews,
    profile,
    progress,
    projects,
    roadmaps,
    skills,
)
from app.core.config import settings
from app.db.initialize import initialize_database


@asynccontextmanager
async def lifespan(application: FastAPI):
    if not getattr(application.state, "skip_database_initialization", False):
        initialize_database()
    yield


app = FastAPI(
    title="StudentPulse AI API",
    description="Backend API for the StudentPulse AI student-success platform.",
    version="0.2.0",
    lifespan=lifespan,
)
allowed_origins = [origin.strip() for origin in settings.frontend_origin.split(",") if origin.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["Authorization", "Content-Type"],
)
register_error_handlers(app)

for route_module in (
    auth,
    ai,
    profile,
    academics,
    skills,
    career_roles,
    roadmaps,
    projects,
    certifications,
    interviews,
    progress,
    dashboard,
):
    app.include_router(route_module.router, prefix="/api/v1")


@app.get("/api/health", tags=["health"])
def health_check() -> dict[str, str]:
    """Report that the API process is responding."""
    return {"status": "ok", "application": "StudentPulse AI"}
