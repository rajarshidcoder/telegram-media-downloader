from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_config
from app.core.db import get_db
from app.core.security import admin_user, current_user
from app.settings import service
from app.telegram.client import telegram

router = APIRouter(prefix="/api/settings", tags=["settings"])


class SettingsOut(BaseModel):
    media_root: str
    download_dir: str
    telegram_api_id: int | None
    telegram_api_hash_set: bool
    jellyfin_public_url: str | None


class StorageIn(BaseModel):
    download_dir: str = Field(min_length=1, max_length=255)


class JellyfinIn(BaseModel):
    url: str = Field(default="", max_length=255)  # empty = fall back to JELLYFIN_PUBLIC_URL in .env


class TelegramCredsIn(BaseModel):
    api_id: int
    api_hash: str = Field(min_length=10, max_length=64)


@router.get("", response_model=SettingsOut, dependencies=[Depends(current_user)])
async def get_settings(db: AsyncSession = Depends(get_db)):
    creds = await service.telegram_credentials(db)
    return SettingsOut(
        media_root=get_config().media_root,
        download_dir=await service.download_dir(db),
        telegram_api_id=creds[0] if creds else None,
        telegram_api_hash_set=creds is not None,
        jellyfin_public_url=await service.jellyfin_public_url(db),
    )


@router.put("/storage", status_code=204, dependencies=[Depends(admin_user)])
async def update_storage(body: StorageIn, db: AsyncSession = Depends(get_db)):
    try:
        path = service.resolve_in_media_root(body.download_dir)
        path.mkdir(parents=True, exist_ok=True)
    except (ValueError, OSError) as e:
        raise HTTPException(400, str(e))
    relative = str(path.relative_to(service.resolve_in_media_root("")))
    await service.set_value(db, service.DOWNLOAD_DIR, relative)
    await db.commit()


@router.put("/jellyfin", status_code=204, dependencies=[Depends(admin_user)])
async def update_jellyfin(body: JellyfinIn, db: AsyncSession = Depends(get_db)):
    url = body.url.strip().rstrip("/")
    if url and not url.startswith(("http://", "https://")):
        raise HTTPException(400, "URL must start with http:// or https://")
    await service.set_value(db, service.JELLYFIN_PUBLIC_URL, url or None)
    await db.commit()


@router.put("/telegram", status_code=204, dependencies=[Depends(admin_user)])
async def update_telegram(body: TelegramCredsIn, db: AsyncSession = Depends(get_db)):
    await service.set_value(db, service.TG_API_ID, str(body.api_id))
    await service.set_value(db, service.TG_API_HASH, body.api_hash.strip())
    await db.commit()
    await telegram.restart()
