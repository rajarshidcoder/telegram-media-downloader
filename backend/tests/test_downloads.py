from pathlib import Path

import pytest

from app.core.db import SessionLocal
from app.downloads import worker as worker_module
from app.downloads.models import DONE, DOWNLOADING, FAILED, QUEUED, Download
from app.downloads.worker import DownloadWorker
from app.settings.service import resolve_in_media_root


class FakeMessage:
    def __init__(self, error: Exception | None = None):
        self.error = error

    async def download_media(self, file, progress_callback):
        Path(file).write_bytes(b"partial")
        if self.error:
            raise self.error
        progress_callback(7, 7)
        return file


async def add_download(message_id: int, status: str = QUEUED) -> int:
    async with SessionLocal() as db:
        row = Download(
            chat_id=-100, message_id=message_id, chat_title="Chat", file_name="movie.mkv",
            size=7, kind="video", folder="videos", status=status,
        )
        db.add(row)
        await db.commit()
        return row.id


async def get(download_id: int) -> Download:
    async with SessionLocal() as db:
        return await db.get(Download, download_id)


def use_message(monkeypatch, message):
    async def fake_get_message(_chat_id, _message_id):
        return message

    monkeypatch.setattr(worker_module.tg_service, "get_message", fake_get_message)


@pytest.mark.asyncio
async def test_download_completes_without_overwriting(db, monkeypatch):
    use_message(monkeypatch, FakeMessage())
    w = DownloadWorker()
    first, second = await add_download(1), await add_download(2)

    for _ in range(2):
        await w.process(await w._claim())

    a, b = await get(first), await get(second)
    assert a.status == b.status == DONE
    assert Path(a.path).name == "movie.mkv" and Path(b.path).name == "movie (1).mkv"
    assert Path(a.path).read_bytes() == b"partial"
    assert not list(Path(a.path).parent.glob("*.part"))


@pytest.mark.asyncio
async def test_failed_download_is_marked_and_cleaned_up(db, monkeypatch):
    use_message(monkeypatch, FakeMessage(error=ConnectionError("network down")))
    w = DownloadWorker()
    download_id = await add_download(3)

    await w.process(await w._claim())

    row = await get(download_id)
    assert row.status == FAILED and "network down" in row.error
    assert not list(resolve_in_media_root("videos").glob("*.part"))


@pytest.mark.asyncio
async def test_interrupted_downloads_are_requeued(db):
    download_id = await add_download(4, status=DOWNLOADING)
    await DownloadWorker().requeue_interrupted()
    assert (await get(download_id)).status == QUEUED


def test_download_folder_cannot_escape_media_root():
    with pytest.raises(ValueError):
        resolve_in_media_root("../../etc")
