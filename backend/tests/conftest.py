"""Isolated SQLite fixtures for API tests."""

import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import sessionmaker

BACKEND_PATH = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_PATH))

from app.api.deps import get_current_student  # noqa: E402
from app.db.session import build_engine, get_db  # noqa: E402
from app.db.initialize import seed_demo_data  # noqa: E402
from app.main import app  # noqa: E402
from app.models.base import Base  # noqa: E402
from app.models import entities as _entities  # noqa: E402,F401


@pytest.fixture
def client(tmp_path):
    test_engine = build_engine(f"sqlite:///{(tmp_path / 'test-studentpulse.db').as_posix()}")
    Base.metadata.create_all(bind=test_engine)
    test_sessions = sessionmaker(bind=test_engine, autoflush=False, autocommit=False, expire_on_commit=False)
    with test_sessions() as seed_session:
        seed_demo_data(seed_session)

    def override_get_db():
        db = test_sessions()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides.pop(get_current_student, None)
    app.state.skip_database_initialization = True
    try:
        with TestClient(app) as test_client:
            yield test_client
    finally:
        app.state.skip_database_initialization = False
        app.dependency_overrides.clear()
        test_engine.dispose()


def register(client: TestClient, email: str) -> tuple[dict, dict]:
    response = client.post("/api/v1/auth/register", json={
        "full_name": "Alex Sample",
        "email": email,
        "password": "SecurePassword123!",
        "college": "Example College",
    })
    assert response.status_code == 201, response.text
    result = response.json()
    return result["student"], {"Authorization": f"Bearer {result['access_token']}"}
