import hashlib
import secrets

from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from fastapi import Cookie, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.models import Password, Session
from app.core.db import get_db, utcnow

COOKIE_NAME = "tm_session"
_hasher = PasswordHasher()


def hash_password(plain: str) -> str:
    return _hasher.hash(plain)


def verify_password(hashed: str, plain: str) -> bool:
    try:
        return _hasher.verify(hashed, plain)
    except VerifyMismatchError:
        return False


def new_token() -> tuple[str, str]:
    """Returns (token for the cookie, hash for the DB)."""
    token = secrets.token_urlsafe(32)
    return token, hash_token(token)


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


async def current_user(
    token: str | None = Cookie(default=None, alias=COOKIE_NAME),
    db: AsyncSession = Depends(get_db),
) -> Password:
    if token:
        user = await db.scalar(
            select(Password)
            .join(Session, Session.password_id == Password.id)
            .where(Session.token_hash == hash_token(token), Session.expires_at > utcnow())
        )
        if user:
            return user
    raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not logged in")


async def admin_user(user: Password = Depends(current_user)) -> Password:
    if not user.is_admin:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Admin only")
    return user
