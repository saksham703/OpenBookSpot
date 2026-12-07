"""Storage-light administrator dashboard and user-management routes."""
from __future__ import annotations

from math import ceil
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import require_admin
from app.core.config import settings
from app.db.session import get_db
from app.models.custom_shelf import CustomShelf, ShelfMembership
from app.models.favorite import Favorite
from app.models.reading_goal import ReadingGoal
from app.models.reading_status import ReadingStatus
from app.models.review import Review
from app.models.user import User
from app.schemas.admin import AdminOverviewOut, AdminUserOut, AdminUserPageOut, AdminUserUpdate
from app.schemas.user import UserOut

router = APIRouter(prefix="/admin", tags=["admin"])


def _scalar_count(statement):
    """Make a correlated per-user count usable inside a list query."""
    return statement.correlate(User).scalar_subquery()


@router.get("/overview", response_model=AdminOverviewOut)
async def admin_overview(
    _admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> AdminOverviewOut:
    """Return live aggregate counts without storing dashboard snapshots."""
    row = (
        await db.execute(
            select(
                func.count(User.id).label("total_users"),
                func.count(User.id)
                .filter(User.is_active.is_(True))
                .label("active_users"),
                func.count(User.id)
                .filter(User.is_active.is_(False))
                .label("disabled_users"),
                func.count(User.id).filter(User.role == "admin").label("admin_users"),
                select(func.count(ReadingStatus.id))
                .scalar_subquery()
                .label("library_entries"),
                select(func.count(Favorite.id)).scalar_subquery().label("favorite_entries"),
                select(func.count(Review.id)).scalar_subquery().label("reviews"),
                select(func.count(CustomShelf.id)).scalar_subquery().label("custom_shelves"),
            ).select_from(User)
        )
    ).one()
    catalogue_books = await db.scalar(
        text(
            """
            SELECT COALESCE(reltuples::bigint, 0)
            FROM pg_class
            WHERE relname = 'books'
              AND relnamespace = 'public'::regnamespace
            """
        )
    )

    return AdminOverviewOut(
        **row._mapping,
        catalogue_books=int(catalogue_books or 0),
    )


@router.get("/users", response_model=AdminUserPageOut)
async def list_admin_users(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    search: str | None = Query(default=None, min_length=1, max_length=200),
    role: Literal["user", "admin"] | None = None,
    is_active: bool | None = None,
    _admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> AdminUserPageOut:
    """List users and their activity aggregates with bounded pagination."""
    conditions = []
    if search:
        pattern = f"%{search.strip()}%"
        conditions.append(or_(User.name.ilike(pattern), User.email.ilike(pattern)))
    if role is not None:
        conditions.append(User.role == role)
    if is_active is not None:
        conditions.append(User.is_active.is_(is_active))

    total = int(
        await db.scalar(select(func.count(User.id)).where(*conditions))
        or 0
    )
    pages = max(1, ceil(total / page_size)) if total else 0
    page = min(page, pages) if pages else 1

    library_count = _scalar_count(
        select(func.count(ReadingStatus.id))
        .select_from(ReadingStatus)
        .where(ReadingStatus.user_id == User.id)
    )
    finished_count = _scalar_count(
        select(func.count(ReadingStatus.id))
        .select_from(ReadingStatus)
        .where(ReadingStatus.user_id == User.id, ReadingStatus.status == "finished")
    )
    favorite_count = _scalar_count(
        select(func.count(Favorite.id))
        .select_from(Favorite)
        .where(Favorite.user_id == User.id)
    )
    review_count = _scalar_count(
        select(func.count(Review.id)).select_from(Review).where(Review.user_id == User.id)
    )
    shelf_count = _scalar_count(
        select(func.count(CustomShelf.id))
        .select_from(CustomShelf)
        .where(CustomShelf.user_id == User.id)
    )
    goal_count = _scalar_count(
        select(func.count(ReadingGoal.id))
        .select_from(ReadingGoal)
        .where(ReadingGoal.user_id == User.id)
    )

    library_last = (
        select(func.max(ReadingStatus.updated_at))
        .where(ReadingStatus.user_id == User.id)
        .correlate(User)
        .scalar_subquery()
    )
    favorite_last = (
        select(func.max(Favorite.created_at))
        .where(Favorite.user_id == User.id)
        .correlate(User)
        .scalar_subquery()
    )
    review_last = (
        select(func.max(Review.updated_at))
        .where(Review.user_id == User.id)
        .correlate(User)
        .scalar_subquery()
    )
    shelf_last = (
        select(func.max(CustomShelf.updated_at))
        .where(CustomShelf.user_id == User.id)
        .correlate(User)
        .scalar_subquery()
    )
    goal_last = (
        select(func.max(ReadingGoal.updated_at))
        .where(ReadingGoal.user_id == User.id)
        .correlate(User)
        .scalar_subquery()
    )
    membership_last = (
        select(func.max(ShelfMembership.created_at))
        .select_from(ShelfMembership)
        .join(CustomShelf, CustomShelf.id == ShelfMembership.shelf_id)
        .where(CustomShelf.user_id == User.id)
        .correlate(User)
        .scalar_subquery()
    )

    result = await db.execute(
        select(
            User.id,
            User.email,
            User.name,
            User.role,
            User.is_active,
            User.email_verified,
            User.created_at,
            func.coalesce(library_count, 0).label("library_count"),
            func.coalesce(finished_count, 0).label("finished_count"),
            func.coalesce(favorite_count, 0).label("favorite_count"),
            func.coalesce(review_count, 0).label("review_count"),
            func.coalesce(shelf_count, 0).label("shelf_count"),
            func.coalesce(goal_count, 0).label("goal_count"),
            func.greatest(
                User.created_at,
                library_last,
                favorite_last,
                review_last,
                shelf_last,
                goal_last,
                membership_last,
            ).label("last_activity_at"),
        )
        .where(*conditions)
        .order_by(User.created_at.desc(), User.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )

    items = [AdminUserOut(**mapping._mapping) for mapping in result.all()]
    return AdminUserPageOut(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        pages=pages,
    )


@router.patch("/users/{user_id}", response_model=UserOut)
async def update_admin_user(
    user_id: int,
    payload: AdminUserUpdate,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> UserOut:
    """Change a user's role or active state with self/last-admin safeguards."""
    target = await db.scalar(select(User).where(User.id == user_id).with_for_update())
    if target is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found")

    next_role = payload.role if "role" in payload.model_fields_set else target.role
    next_is_active = (
        payload.is_active if "is_active" in payload.model_fields_set else target.is_active
    )
    changed = next_role != target.role or next_is_active != target.is_active
    if not changed:
        return UserOut.model_validate(target)
    if target.id == admin.id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You cannot modify your own account")

    bootstrap_email = (settings.first_admin_email or "").lower()
    if (
        bootstrap_email
        and target.email.lower() == bootstrap_email
        and (next_role != "admin" or not next_is_active)
    ):
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "The configured bootstrap administrator cannot be disabled or demoted",
        )

    removes_active_admin = (
        target.role == "admin"
        and target.is_active
        and (next_role != "admin" or not next_is_active)
    )
    if removes_active_admin:
        active_admin_ids = (
            await db.scalars(
                select(User.id)
                .where(User.role == "admin", User.is_active.is_(True))
                .with_for_update()
            )
        ).all()
        if len(active_admin_ids) <= 1:
            raise HTTPException(
                status.HTTP_409_CONFLICT,
                "At least one active administrator must remain",
            )

    target.role = next_role
    target.is_active = next_is_active
    await db.commit()
    await db.refresh(target)
    return UserOut.model_validate(target)
