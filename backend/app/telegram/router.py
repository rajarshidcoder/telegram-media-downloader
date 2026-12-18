from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import FileResponse
from pydantic import BaseModel

from app.core.security import admin_user, current_user
from app.telegram import service
from app.telegram.client import telegram

router = APIRouter(prefix="/api/telegram", tags=["telegram"], dependencies=[Depends(current_user)])


class PhoneIn(BaseModel):
    phone: str


class CodeIn(BaseModel):
    code: str


class TwoFactorIn(BaseModel):
    password: str


@router.get("/status")
async def status():
    return await telegram.status()


@router.post("/login/code", status_code=204, dependencies=[Depends(admin_user)])
async def send_code(body: PhoneIn):
    await telegram.send_code(body.phone)


@router.post("/login/verify", dependencies=[Depends(admin_user)])
async def verify_code(body: CodeIn):
    return {"needs_password": await telegram.sign_in_code(body.code)}


@router.post("/login/password", status_code=204, dependencies=[Depends(admin_user)])
async def verify_password(body: TwoFactorIn):
    await telegram.sign_in_password(body.password)


@router.post("/logout", status_code=204, dependencies=[Depends(admin_user)])
async def logout():
    await telegram.log_out()


@router.get("/dialogs")
async def dialogs():
    return await service.list_dialogs()


@router.get("/chats/{chat_id}/media")
async def media(
    chat_id: int,
    q: str | None = None,
    kind: Literal["all", "video", "photo", "document", "audio"] = "all",
    offset_id: int = 0,
    limit: int = Query(20, ge=1, le=50),
):
    return await service.list_media(chat_id, q, kind, offset_id, limit)


@router.get("/chats/{chat_id}/media/{message_id}/thumb")
async def thumb(chat_id: int, message_id: int):
    path = await service.thumbnail(chat_id, message_id)
    if path is None:
        raise HTTPException(404, "No preview")
    return FileResponse(path, media_type="image/jpeg", headers={"Cache-Control": "private, max-age=86400"})
