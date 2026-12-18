import re
from pathlib import Path

from telethon.tl import types

from app.telegram.client import telegram

THUMB_DIR = Path("/tmp/telemedia-thumbs")
SCAN_LIMIT = 2000  # messages checked per page; <= 3000 so Telethon does not sleep between batches

KIND_FILTERS = {
    "all": None,
    "video": types.InputMessagesFilterVideo,
    "photo": types.InputMessagesFilterPhotos,
    "document": types.InputMessagesFilterDocument,
    "audio": types.InputMessagesFilterMusic,
}


def _kind(msg) -> str:
    if msg.photo:
        return "photo"
    if msg.video:
        return "video"
    if msg.audio or msg.voice:
        return "audio"
    return "document"


def _is_media(msg) -> bool:
    return msg.file is not None and not msg.sticker and not isinstance(msg.media, types.MessageMediaWebPage)


def safe_name(name: str) -> str:
    return re.sub(r'[\\/:*?"<>|\x00-\x1f]+', " ", name).strip(" .")[:200]


def file_name(msg) -> str:
    """Original file name, else the first caption line, else <message id>; always with an extension."""
    if msg.file.name and safe_name(msg.file.name):
        return safe_name(msg.file.name)
    caption = (msg.message or "").strip().splitlines()
    base = safe_name(caption[0])[:120] if caption else ""
    return f"{base or msg.id}{msg.file.ext or ''}"


def serialize(chat_id: int, msg) -> dict:
    return {
        "chat_id": chat_id,
        "message_id": msg.id,
        "name": file_name(msg),
        "size": msg.file.size or 0,
        "mime": msg.file.mime_type,
        "kind": _kind(msg),
        "date": msg.date,
        "caption": (msg.message or "")[:300],
        "duration": msg.file.duration,
    }


async def list_dialogs() -> list[dict]:
    client = await telegram.ready()
    result = []
    for d in await client.get_dialogs():
        kind = "channel" if d.is_channel and not d.is_group else "group" if d.is_group else "user"
        result.append({"chat_id": d.id, "title": d.name or str(d.id), "kind": kind})
    return result


async def list_media(chat_id: int, query: str | None, kind: str, offset_id: int, limit: int) -> dict:
    """One page of media, newest first. The query is a case-insensitive substring of file name or caption
    ("doom" finds "Doomsday"). Each page checks at most SCAN_LIMIT messages; next_offset_id continues older."""
    client = await telegram.ready()
    entity = await telegram.entity(chat_id)
    needle = (query or "").strip().lower()
    items, last_id, scanned = [], offset_id, 0
    async for msg in client.iter_messages(entity, filter=KIND_FILTERS[kind], offset_id=offset_id, limit=SCAN_LIMIT):
        last_id, scanned = msg.id, scanned + 1
        if _is_media(msg) and (not needle or needle in f"{file_name(msg)}\n{msg.message or ''}".lower()):
            items.append(serialize(chat_id, msg))
            if len(items) == limit:
                return {"items": items, "next_offset_id": last_id}
    return {"items": items, "next_offset_id": last_id if scanned == SCAN_LIMIT else None}


async def get_message(chat_id: int, message_id: int):
    client = await telegram.ready()
    msg = await client.get_messages(await telegram.entity(chat_id), ids=message_id)
    return msg if msg and _is_media(msg) else None


async def thumbnail(chat_id: int, message_id: int) -> Path | None:
    """Cached JPEG preview of a media message, None when it has no preview."""
    path = THUMB_DIR / f"{chat_id}_{message_id}.jpg"
    if path.exists():
        return path
    msg = await get_message(chat_id, message_id)
    if msg is None:
        return None
    sizes = msg.photo.sizes if msg.photo else (msg.document.thumbs or []) if msg.document else []
    if not sizes:
        return None
    THUMB_DIR.mkdir(parents=True, exist_ok=True)
    # Photos: second-largest size keeps grids light; documents: their largest thumb.
    thumb = -2 if msg.photo and len(sizes) > 1 else -1
    result = await (await telegram.ready()).download_media(msg, file=str(path), thumb=thumb)
    return Path(result) if result else None
