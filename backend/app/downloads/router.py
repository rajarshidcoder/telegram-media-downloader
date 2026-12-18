import asyncio
import json
from datetime import datetime
from pathlib import Path
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.chats.models import SelectedChat
from app.core.db import SessionLocal, get_db
from app.core.security import current_user
from app.downloads.models import CANCELLED, DONE, DOWNLOADING, FAILED, QUEUED, Download
from app.downloads.worker import worker
from app.settings.service import download_dir
from app.telegram import service as tg_service

router = APIRouter(prefix="/api/downloads", tags=["downloads"], dependencies=[Depends(current_user)])

ACTIVE = (QUEUED, DOWNLOADING)
HISTORY = (DONE, FAILED, CANCELLED)


class DownloadIn(BaseModel):
    chat_id: int
    message_id: int
    file_name: str | None = Field(default=None, max_length=200)  # rename; the original extension is kept


class DownloadOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    chat_id: int
    message_id: int
    chat_title: str
    file_name: str
    size: int
    kind: str
    folder: str
    status: str
    downloaded_bytes: int
    path: str | None
    error: str | None
    created_at: datetime
    finished_at: datetime | None


def _out(row: Download) -> DownloadOut:
    out = DownloadOut.model_validate(row)
    if row.status == DOWNLOADING:
        out.downloaded_bytes = worker.progress.get(row.id, 0)
    return out


def _with_extension(requested: str, original: str) -> str:
    """Cleaned-up requested name, always ending with the original file's extension."""
    name = tg_service.safe_name(requested) or original
    ext = Path(original).suffix
    return name if not ext or name.lower().endswith(ext.lower()) else name + ext


async def _list(db: AsyncSession, statuses: tuple[str, ...], limit: int) -> list[DownloadOut]:
    rows = await db.scalars(select(Download).where(Download.status.in_(statuses)).order_by(Download.id.desc()).limit(limit))
    return [_out(r) for r in rows]


@router.get("", response_model=list[DownloadOut])
async def list_downloads(scope: Literal["active", "history"] = "active", db: AsyncSession = Depends(get_db)):
    return await _list(db, ACTIVE, 500) if scope == "active" else await _list(db, HISTORY, 100)


@router.get("/events")
async def download_events(request: Request, db: AsyncSession = Depends(get_db)):
    """Server-sent events: pushes the in-progress list whenever it changes (at most once a second), instead of
    the browser polling. Sends nothing while idle except a keep-alive comment every 15 s."""
    await db.close()  # auth is done; don't hold a pooled DB connection for the lifetime of the stream

    async def stream():
        seen, quiet = -1, 0
        while not await request.is_disconnected():
            if worker.version != seen:
                seen, quiet = worker.version, 0
                async with SessionLocal() as s:
                    active = await _list(s, ACTIVE, 500)
                yield f"data: {json.dumps([d.model_dump(mode='json') for d in active])}\n\n"
            elif (quiet := quiet + 1) >= 15:
                quiet = 0
                yield ": keep-alive\n\n"
            await asyncio.sleep(1)

    headers = {"Cache-Control": "no-cache", "X-Accel-Buffering": "no"}  # X-Accel: tell nginx not to buffer
    return StreamingResponse(stream(), media_type="text/event-stream", headers=headers)


@router.post("", response_model=DownloadOut, status_code=202)
async def create_download(body: DownloadIn, db: AsyncSession = Depends(get_db)):
    row = await db.scalar(
        select(Download).where(Download.chat_id == body.chat_id, Download.message_id == body.message_id)
    )
    if row is not None:
        on_disk = row.status == DONE and row.path and Path(row.path).exists()
        if row.status in ACTIVE or on_disk:
            return _out(row)

    # Read everything from the DB before adding/changing the row: a query would autoflush a half-filled row.
    folder = await download_dir(db)
    if row is None:
        msg = await tg_service.get_message(body.chat_id, body.message_id)
        if msg is None:
            raise HTTPException(404, "Media not found")
        info = tg_service.serialize(body.chat_id, msg)
        chat = await db.get(SelectedChat, body.chat_id)
        row = Download(
            chat_id=body.chat_id, message_id=body.message_id, chat_title=chat.title if chat else str(body.chat_id),
            file_name=info["name"], size=info["size"], kind=info["kind"], folder=folder,
        )
        db.add(row)
    if body.file_name:
        row.file_name = _with_extension(body.file_name, row.file_name)
    # new, failed, cancelled or deleted-from-disk: (re)queue into the current download folder
    row.status, row.error, row.path, row.downloaded_bytes, row.finished_at = QUEUED, None, None, 0, None
    row.folder = folder
    await db.commit()
    worker.notify()
    return _out(row)


@router.post("/{download_id}/cancel", response_model=DownloadOut)
async def cancel_download(download_id: int, db: AsyncSession = Depends(get_db)):
    row = await db.get(Download, download_id)
    if row is None:
        raise HTTPException(404, "Not found")
    if row.status == QUEUED:
        row.status = CANCELLED
        await db.commit()
        worker.notify()
    elif row.status == DOWNLOADING:
        worker.cancel(row.id)  # the worker marks it cancelled
    return _out(row)
