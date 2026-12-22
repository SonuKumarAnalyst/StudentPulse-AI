"""Idempotent, non-destructive SQLite additions for existing local databases."""

from sqlalchemy import Engine, inspect, text


SQLITE_ADDITIONS = {
    "projects": {
        "category": "VARCHAR(80) NOT NULL DEFAULT 'General'",
        "github_url": "VARCHAR(500)",
        "live_demo_url": "VARCHAR(500)",
        "start_date": "DATE",
        "completion_date": "DATE",
        "status": "VARCHAR(20) NOT NULL DEFAULT 'planned'",
        "skills_demonstrated": "JSON NOT NULL DEFAULT '[]'",
    },
    "certifications": {
        "category": "VARCHAR(80) NOT NULL DEFAULT 'General'",
        "credential_id": "VARCHAR(160)",
        "verification_status": "VARCHAR(30) NOT NULL DEFAULT 'self_reported'",
    },
    "interview_practice_sessions": {
        "interview_type": "VARCHAR(20) NOT NULL DEFAULT 'technical'",
        "difficulty": "VARCHAR(20) NOT NULL DEFAULT 'intermediate'",
    },
}


def upgrade_sqlite_schema(engine: Engine) -> None:
    """Add fields to older SQLite tables without dropping or rewriting user rows."""
    if engine.dialect.name != "sqlite":
        return
    inspector = inspect(engine)
    tables = set(inspector.get_table_names())
    with engine.begin() as connection:
        for table, additions in SQLITE_ADDITIONS.items():
            if table not in tables:
                continue
            existing = {column["name"] for column in inspect(connection).get_columns(table)}
            for name, definition in additions.items():
                if name not in existing:
                    connection.execute(text(f'ALTER TABLE "{table}" ADD COLUMN "{name}" {definition}'))
                    existing.add(name)
        if "projects" in tables:
            connection.execute(text("CREATE INDEX IF NOT EXISTS ix_projects_status ON projects (status)"))
