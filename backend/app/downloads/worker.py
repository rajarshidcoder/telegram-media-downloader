"""Background download service: N loops pull queued rows from the DB and download them with Telethon."""

import asyncio
import logging
from pathlib import Path

import httpx
from sqlalchemy import select, update

from app.core.config import get_config
from app.core.db import SessionLocal, utcnow
from app.downloads.models import CANCELLED, DONE, DOWNLOADING, FAILED, QUEUED, Download
from app.settings.service import resolve_in_media_root
from app.telegram import service as tg_service

log = logging.getLogger(__name__)


def unique_path(path: Path) -> Path:
    """path, or 'name (n).ext' when that file already exists."""
    n = 1
    candidate = path
    while candidate.exists():
        candidate = path.with_name(f"{path.stem} ({n}){path.suffix}")
        n += 1
    return candidate


async def refresh_jellyfin() -> None:
    cfg = get_config()
    if not cfg.jellyfin_api_key:
        return
    try:
        async with httpx.AsyncClient(timeout=10) as http:
            await http.post(
                f"{cfg.jellyfin_url}/Library/Refresh",
                headers={"Authorization": f'MediaBrowser Token="{cfg.jellyfin_api_key}"'},
            )
    except httpx.HTTPError as e:
        log.warning("Jellyfin refresh failed: %s", e)


class DownloadWorker:
    def __init__(self) -> None:
        self.progress: dict[int, int] = {}  # live bytes for rows being downloaded (not written to DB)
        self._running: dict[int, asyncio.Task] = {}
        self._loops: list[asyncio.Task] = []
        self._wake = asyncio.Event()
        self._claim_lock = asyncio.Lock()
        self._stopping = False

    async def start(self) -> None:
        await self.requeue_interrupted()
        self._loops = [asyncio.create_task(self._loop()) for _ in range(get_config().download_concurrency)]

    async def stop(self) -> None:
        self._stopping = True
        for task in [*self._loops, *self._running.values()]:
            task.cancel()
        await asyncio.gather(*self._loops, *self._running.values(), return_exceptions=True)

    def notify(self) -> None:
        self._wake.set()

    def cancel(self, download_id: int) -> bool:
        task = self._running.get(download_id)
        if task:
            task.cancel()
        return task is not None

    async def requeue_interrupted(self) -> None:
        """Rows left 'downloading' by a restart go back in the queue."""
        async with SessionLocal() as db:
            await db.execute(update(Download).where(Download.status == DOWNLOADING).values(status=QUEUED))
            await db.commit()

    async def _loop(self) -> None:
        while True:
            self._wake.clear()
            download_id = await self._claim()
            if download_id is None:
                try:
                    await asyncio.wait_for(self._wake.wait(), timeout=30)
                except TimeoutError:
                    pass
                continue
            task = asyncio.create_task(self.process(download_id))
            self._running[download_id] = task
            try:
                await asyncio.wait([task])  # unlike `await task`, does not raise when the task is cancelled
            finally:
                self._running.pop(download_id, None)
                self.progress.pop(download_id, None)

    async def _claim(self) -> int | None:
        async with self._claim_lock, SessionLocal() as db:
            row = await db.scalar(select(Download).where(Download.status == QUEUED).order_by(Download.id).limit(1))
            if row is None:
                return None
            row.status = DOWNLOADING
            await db.commit()
            return row.id

    async def process(self, download_id: int) -> None:
        async with SessionLocal() as db:
            row = await db.get(Download, download_id)
            part: Path | None = None
            try:
                msg = await tg_service.get_message(row.chat_id, row.message_id)
                if msg is None:
                    raise RuntimeError("Message no longer exists on Telegram")
                folder = resolve_in_media_root(row.folder)
                folder.mkdir(parents=True, exist_ok=True)
                final = unique_path(folder / row.file_name)
                part = final.with_name(final.name + ".part")
                await msg.download_media(
                    file=str(part),
                    progress_callback=lambda done, _total: self.progress.__setitem__(download_id, done),
                )
                part.rename(final)
                row.status, row.path, row.downloaded_bytes, row.error = DONE, str(final), row.size, None
            except asyncio.CancelledError:
                if part:
                    part.unlink(missing_ok=True)
                if self._stopping:
                    raise  # app shutdown: row stays 'downloading' and is requeued on next start
                row.status = CANCELLED
            except Exception as e:
                log.exception("Download %s failed", download_id)
                if part:
                    part.unlink(missing_ok=True)
                row.status, row.error = FAILED, str(e)[:500] or e.__class__.__name__
            row.finished_at = utcnow()
            await db.commit()
        if row.status == DONE:
            await refresh_jellyfin()


worker = DownloadWorker()
