from datetime import datetime
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.chats.models import SelectedChat
from app.core.db import get_db
from app.core.security import current_user
from app.downloads.models import CANCELLED, DONE, DOWNLOADING, QUEUED, Download
from app.downloads.worker import worker
from app.settings.service import download_dir
from app.telegram import service as tg_service

router = APIRouter(prefix="/api/downloads", tags=["downloads"], dependencies=[Depends(current_user)])


class DownloadIn(BaseModel):
    chat_id: int
    message_id: int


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


@router.get("", response_model=list[DownloadOut])
async def list_downloads(db: AsyncSession = Depends(get_db)):
    rows = await db.scalars(select(Download).order_by(Download.id.desc()).limit(200))
    return [_out(r) for r in rows]


@router.post("", response_model=DownloadOut, status_code=202)
async def create_download(body: DownloadIn, db: AsyncSession = Depends(get_db)):
    row = await db.scalar(
        select(Download).where(Download.chat_id == body.chat_id, Download.message_id == body.message_id)
    )
    if row is not None:
        on_disk = row.status == DONE and row.path and Path(row.path).exists()
        if row.status in (QUEUED, DOWNLOADING) or on_disk:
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
    elif row.status == DOWNLOADING:
        worker.cancel(row.id)  # the worker marks it cancelled
    return _out(row)
