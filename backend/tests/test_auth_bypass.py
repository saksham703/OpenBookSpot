"""Tests for the temporary local authentication bypass."""
from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from app.core.config import settings


def test_auth_bypass_returns_development_user_without_token(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(settings, "auth_bypass", True)

    response = client.get("/api/v1/auth/me")

    assert response.status_code == 200
    assert response.json()["id"] > 0
    assert response.json()["role"] == "admin"
    assert response.json()["email"] == "local.dev@openbookspot.example"
