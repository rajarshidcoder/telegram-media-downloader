from pathlib import Path

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_config
from app.settings.models import Setting

DOWNLOAD_DIR = "download_dir"
TG_API_ID = "telegram_api_id"
TG_API_HASH = "telegram_api_hash"
TG_SESSION = "telegram_session"
JELLYFIN_PUBLIC_URL = "jellyfin_public_url"


async def get_value(db: AsyncSession, key: str) -> str | None:
    row = await db.get(Setting, key)
    return row.value if row else None


async def set_value(db: AsyncSession, key: str, value: str | None) -> None:
    row = await db.get(Setting, key)
    if value is None:
        if row:
            await db.delete(row)
    elif row:
        row.value = value
    else:
        db.add(Setting(key=key, value=value))


async def download_dir(db: AsyncSession) -> str:
    return await get_value(db, DOWNLOAD_DIR) or get_config().default_download_dir


async def jellyfin_public_url(db: AsyncSession) -> str | None:
    return await get_value(db, JELLYFIN_PUBLIC_URL) or get_config().jellyfin_public_url


async def telegram_credentials(db: AsyncSession) -> tuple[int, str] | None:
    """DB override first, then .env. None when not configured."""
    cfg = get_config()
    api_id = await get_value(db, TG_API_ID) or cfg.telegram_api_id
    api_hash = await get_value(db, TG_API_HASH) or cfg.telegram_api_hash
    return (int(api_id), api_hash) if api_id and api_hash else None


def resolve_in_media_root(relative: str) -> Path:
    """Absolute path for a folder under MEDIA_ROOT; rejects anything escaping it."""
    root = Path(get_config().media_root).resolve()
    path = (root / relative.strip().strip("/")).resolve()
    if not path.is_relative_to(root):
        raise ValueError("Folder must be inside the media root")
    return path
