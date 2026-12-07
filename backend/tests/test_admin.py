"""Focused security and safety tests for administrator user management."""
from __future__ import annotations

from datetime import UTC, datetime
from types import SimpleNamespace

import pytest
from fastapi import HTTPException
from fastapi.security import HTTPAuthorizationCredentials
from fastapi.testclient import TestClient

from app.api import deps
from app.api.deps import require_admin
from app.api.routes import admin, auth
from app.core.config import settings
from app.core.security import hash_password
from app.main import create_app
from app.models.user import User
from app.schemas.admin import AdminUserUpdate
from app.schemas.auth import GoogleLoginRequest, LoginRequest


class _DbResult:
    def __init__(self, values: list[int]) -> None:
        self._values = values

    def all(self) -> list[int]:
        return self._values


class _ScalarSession:
    def __init__(self, value: User | None) -> None:
        self.value = value

    async def scalar(self, _statement) -> User | None:
        return self.value


class _AdminSession(_ScalarSession):
    def __init__(
        self,
        target: User | None,
        active_admin_ids: list[int],
    ) -> None:
        super().__init__(target)
        self.active_admin_ids = active_admin_ids
        self.committed = False
        self.refreshed: User | None = None

    async def scalars(self, _statement) -> _DbResult:
        return _DbResult(self.active_admin_ids)

    async def commit(self) -> None:
        self.committed = True

    async def refresh(self, user: User) -> None:
        self.refreshed = user


class _TokenSession(_ScalarSession):
    async def get(self, _model, _user_id: int) -> User | None:
        return self.value


def _user(
    user_id: int,
    *,
    role: str = "user",
    is_active: bool = True,
    email: str | None = None,
    password: str | None = None,
) -> User:
    return User(
        id=user_id,
        email=email or f"user-{user_id}@example.com",
        name=f"User {user_id}",
        password=password,
        role=role,
        is_active=is_active,
        email_verified=True,
        created_at=datetime.now(UTC),
    )


def test_admin_routes_are_registered_and_require_authentication(client: TestClient) -> None:
    paths = create_app().openapi()["paths"]
    assert {"get"} <= paths["/api/v1/admin/overview"].keys()
    assert {"get"} <= paths["/api/v1/admin/users"].keys()
    assert {"patch"} <= paths["/api/v1/admin/users/{user_id}"].keys()

    assert client.get("/api/v1/admin/overview").status_code in (401, 403)
    assert client.get("/api/v1/admin/users").status_code in (401, 403)


@pytest.mark.asyncio
async def test_require_admin_rejects_regular_user() -> None:
    with pytest.raises(HTTPException) as exc_info:
        await require_admin(_user(1))

    assert exc_info.value.status_code == 403


@pytest.mark.asyncio
async def test_disabled_user_token_is_rejected(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(deps, "decode_access_token", lambda _token: {"sub": "7"})
    disabled = _user(7, is_active=False)

    with pytest.raises(HTTPException) as exc_info:
        await deps.get_current_user(
            HTTPAuthorizationCredentials(scheme="Bearer", credentials="signed-token"),
            _TokenSession(disabled),
        )

    assert exc_info.value.status_code == 403
    assert exc_info.value.detail == "This account has been disabled"


@pytest.mark.asyncio
async def test_disabled_local_account_cannot_log_in() -> None:
    disabled = _user(
        3,
        is_active=False,
        password=hash_password("correct-password"),
    )
    payload = LoginRequest(email=disabled.email, password="correct-password")

    with pytest.raises(HTTPException) as exc_info:
        await auth.login.__wrapped__(
            SimpleNamespace(),
            SimpleNamespace(),
            payload,
            _ScalarSession(disabled),
        )

    assert exc_info.value.status_code == 403


@pytest.mark.asyncio
async def test_disabled_google_account_cannot_log_in(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    disabled = _user(4, is_active=False, email="google@example.com")
    monkeypatch.setattr(settings, "google_client_id", "configured-client")
    monkeypatch.setattr(
        auth.google_id_token,
        "verify_oauth2_token",
        lambda *_args, **_kwargs: {
            "email": disabled.email,
            "email_verified": True,
            "name": disabled.name,
        },
    )

    with pytest.raises(HTTPException) as exc_info:
        await auth.google_login.__wrapped__(
            SimpleNamespace(),
            SimpleNamespace(),
            GoogleLoginRequest(id_token="google-token"),
            _ScalarSession(disabled),
        )

    assert exc_info.value.status_code == 403


@pytest.mark.asyncio
async def test_admin_cannot_modify_own_account(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "first_admin_email", None)
    acting_admin = _user(1, role="admin")

    with pytest.raises(HTTPException) as exc_info:
        await admin.update_admin_user(
            acting_admin.id,
            AdminUserUpdate(is_active=False),
            acting_admin,
            _AdminSession(acting_admin, [acting_admin.id]),
        )

    assert exc_info.value.status_code == 403


@pytest.mark.asyncio
async def test_bootstrap_admin_cannot_be_disabled(monkeypatch: pytest.MonkeyPatch) -> None:
    bootstrap = _user(1, role="admin", email="owner@example.com")
    monkeypatch.setattr(settings, "first_admin_email", bootstrap.email)

    with pytest.raises(HTTPException) as exc_info:
        await admin.update_admin_user(
            bootstrap.id,
            AdminUserUpdate(is_active=False),
            _user(2, role="admin"),
            _AdminSession(bootstrap, [bootstrap.id, 2]),
        )

    assert exc_info.value.status_code == 409


@pytest.mark.asyncio
async def test_last_active_admin_cannot_be_disabled(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "first_admin_email", None)
    target = _user(2, role="admin")

    with pytest.raises(HTTPException) as exc_info:
        await admin.update_admin_user(
            target.id,
            AdminUserUpdate(is_active=False),
            _user(9, role="admin"),
            _AdminSession(target, [target.id]),
        )

    assert exc_info.value.status_code == 409


@pytest.mark.asyncio
async def test_admin_can_disable_regular_user(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "first_admin_email", None)
    target = _user(2)
    session = _AdminSession(target, [1])

    updated = await admin.update_admin_user(
        target.id,
        AdminUserUpdate(is_active=False),
        _user(1, role="admin"),
        session,
    )

    assert updated.is_active is False
    assert session.committed is True
    assert session.refreshed is target


def test_admin_update_rejects_null_or_empty_payload() -> None:
    with pytest.raises(ValueError):
        AdminUserUpdate()
    with pytest.raises(ValueError):
        AdminUserUpdate(role=None)
