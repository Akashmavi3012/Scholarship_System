"""Pytest fixtures providing an isolated temporary SQLite database per test session."""

from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.core.config import settings
from app.main import create_app


@pytest.fixture()
def client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "test_admissions.db"
    monkeypatch.setattr(settings, "database_path", str(db_file))
    app = create_app()
    with TestClient(app) as test_client:
        yield test_client
