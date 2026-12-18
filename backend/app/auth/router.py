import asyncio

from fastapi import APIRouter, Cookie, Depends, HTTPException, Response, status
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import service
from app.auth.models import Password, Session
from app.auth.schemas import LoginIn, PasswordIn, PasswordOut, ProfileIn, UserOut
from app.core.config import get_config
from app.core.db import get_db
from app.core.security import COOKIE_NAME, admin_user, current_user, hash_password, hash_token

router = APIRouter(prefix="/api", tags=["auth"])


@router.post("/auth/login", response_model=UserOut)
async def login(body: LoginIn, response: Response, db: AsyncSession = Depends(get_db)):
    user = await service.find_password(db, body.password)
    if user is None:
        await asyncio.sleep(1)  # slows down guessing
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Wrong password")
    token = await service.create_session(db, user)
    cfg = get_config()
    response.set_cookie(
        COOKIE_NAME, token, max_age=cfg.session_days * 86400,
        httponly=True, samesite="lax", secure=cfg.cookie_secure,
    )
    return user


@router.post("/auth/logout", status_code=204)
async def logout(
    response: Response,
    token: str | None = Cookie(default=None, alias=COOKIE_NAME),
    db: AsyncSession = Depends(get_db),
):
    if token:
        await db.execute(delete(Session).where(Session.token_hash == hash_token(token)))
        await db.commit()
    response.delete_cookie(COOKIE_NAME)


@router.get("/auth/me", response_model=UserOut)
async def me(user: Password = Depends(current_user)):
    return user


@router.patch("/auth/me", response_model=UserOut)
async def update_profile(body: ProfileIn, user: Password = Depends(current_user), db: AsyncSession = Depends(get_db)):
    user.label = body.label  # same request-scoped session as current_user
    await db.commit()
    return user


# --- Alternative passwords (admin only) ---

@router.get("/passwords", response_model=list[PasswordOut], dependencies=[Depends(admin_user)])
async def list_passwords(db: AsyncSession = Depends(get_db)):
    return (await db.scalars(select(Password).order_by(Password.id))).all()


@router.post("/passwords", response_model=PasswordOut, status_code=201, dependencies=[Depends(admin_user)])
async def add_password(body: PasswordIn, db: AsyncSession = Depends(get_db)):
    if await service.find_password(db, body.password):
        raise HTTPException(status.HTTP_409_CONFLICT, "This password is already in use")
    row = Password(label=body.label, hash=hash_password(body.password))
    db.add(row)
    await db.commit()
    return row


@router.delete("/passwords/{password_id}", status_code=204, dependencies=[Depends(admin_user)])
async def delete_password(password_id: int, db: AsyncSession = Depends(get_db)):
    row = await db.get(Password, password_id)
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Not found")
    if row.is_admin:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "The admin password is managed in .env")
    await db.execute(delete(Session).where(Session.password_id == row.id))
    await db.delete(row)
    await db.commit()
