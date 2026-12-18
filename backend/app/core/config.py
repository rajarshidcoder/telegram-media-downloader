from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Config(BaseSettings):
    """Values read from the environment (.env). Runtime-editable values live in the settings table."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore", env_ignore_empty=True)

    database_url: str
    admin_password: str

    telegram_api_id: int | None = None
    telegram_api_hash: str | None = None

    media_root: str = "/media"
    default_download_dir: str = "videos"
    download_concurrency: int = 2

    session_days: int = 30
    cookie_secure: bool = False

    jellyfin_url: str = "http://jellyfin:8096"  # internal, for library refresh
    jellyfin_public_url: str | None = None  # browser link when the app is opened via a domain
    jellyfin_api_key: str | None = None


@lru_cache
def get_config() -> Config:
    return Config()
