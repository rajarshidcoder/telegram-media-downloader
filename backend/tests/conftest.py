import os
import tempfile

_tmp = tempfile.mkdtemp()
os.environ.update(
    DATABASE_URL=f"sqlite+aiosqlite:///{_tmp}/test.db",
    ADMIN_PASSWORD="admin-secret",
    MEDIA_ROOT=f"{_tmp}/media",
)

import httpx  # noqa: E402
import pytest_asyncio  # noqa: E402

from app.auth.service import sync_admin_password  # noqa: E402
from app.core.db import Base, SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402


@pytest_asyncio.fixture
async def db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)
    async with SessionLocal() as session:
        await sync_admin_password(session)
        yield session
    await engine.dispose()  # connections are bound to this test's event loop


@pytest_asyncio.fixture
async def make_client(db):
    """Factory for independent HTTP clients (separate cookie jars). Lifespan is not run: no Telegram, no worker."""
    clients = []

    def make() -> httpx.AsyncClient:
        c = httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test")
        clients.append(c)
        return c

    yield make
    for c in clients:
        await c.aclose()
