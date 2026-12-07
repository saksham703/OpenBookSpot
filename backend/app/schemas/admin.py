"""Schemas for administrator dashboard responses and user updates."""
from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, model_validator

from app.schemas.user import UserOut


class AdminOverviewOut(BaseModel):
    """Live aggregate counts derived from existing application tables."""

    total_users: int
    active_users: int
    disabled_users: int
    admin_users: int
    catalogue_books: int
    library_entries: int
    favorite_entries: int
    reviews: int
    custom_shelves: int


class AdminUserOut(UserOut):
    """User account enriched with bounded activity aggregates."""

    library_count: int
    finished_count: int
    favorite_count: int
    review_count: int
    shelf_count: int
    goal_count: int
    last_activity_at: datetime


class AdminUserPageOut(BaseModel):
    """Paginated administrator user-list response."""

    items: list[AdminUserOut]
    total: int
    page: int
    page_size: int
    pages: int


class AdminUserUpdate(BaseModel):
    """Mutable administrator-managed account fields."""

    role: Literal["user", "admin"] | None = None
    is_active: bool | None = None

    @model_validator(mode="after")
    def require_non_null_update(self) -> AdminUserUpdate:
        if not self.model_fields_set:
            raise ValueError("At least one account field is required")
        if "role" in self.model_fields_set and self.role is None:
            raise ValueError("role cannot be null")
        if "is_active" in self.model_fields_set and self.is_active is None:
            raise ValueError("is_active cannot be null")
        return self
