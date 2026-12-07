"""Idempotent schema migration for reversible admin user management.

Run once before deploying the admin dashboard:
    python migrate_admin_dashboard.py
"""
from __future__ import annotations

import asyncio
import sys

if sys.platform == "win32":
    asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())

from sqlalchemy import text  # noqa: E402

from app.db.session import engine  # noqa: E402

_STATEMENT = """
ALTER TABLE users
ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE
"""


async def main() -> None:
    async with engine.begin() as connection:
        await connection.execute(text(_STATEMENT))
    print("Admin dashboard migration complete.")


if __name__ == "__main__":
    asyncio.run(main())
