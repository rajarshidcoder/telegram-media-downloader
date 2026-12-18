from datetime import timedelta

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.models import Password, Session
from app.core.config import get_config
from app.core.db import utcnow
from app.core.security import hash_password, new_token, verify_password


async def sync_admin_password(db: AsyncSession) -> None:
    """Create the admin from .env, or update its hash when the .env password changed (logging old sessions out)."""
    plain = get_config().admin_password
    admin = await db.scalar(select(Password).where(Password.is_admin))
    if admin is None:
        db.add(Password(label="Admin", hash=hash_password(plain), is_admin=True))
    elif not verify_password(admin.hash, plain):
        admin.hash = hash_password(plain)
        await db.execute(delete(Session).where(Session.password_id == admin.id))
    await db.commit()


async def find_password(db: AsyncSession, plain: str) -> Password | None:
    for row in await db.scalars(select(Password)):
        if verify_password(row.hash, plain):
            return row
    return None


async def create_session(db: AsyncSession, user: Password) -> str:
    token, token_hash = new_token()
    expires = utcnow() + timedelta(days=get_config().session_days)
    db.add(Session(token_hash=token_hash, password_id=user.id, expires_at=expires))
    await db.execute(delete(Session).where(Session.expires_at < utcnow()))
    await db.commit()
    return token
