import asyncio
from logging.config import fileConfig

from alembic import context

from app.auth.models import Password, Session  # noqa: F401  (register tables)
from app.chats.models import SelectedChat  # noqa: F401
from app.core.db import Base, engine
from app.downloads.models import Download  # noqa: F401
from app.settings.models import Setting  # noqa: F401

fileConfig(context.config.config_file_name)


def run(connection) -> None:
    context.configure(connection=connection, target_metadata=Base.metadata)
    with context.begin_transaction():
        context.run_migrations()


async def main() -> None:
    async with engine.connect() as conn:
        await conn.run_sync(run)
    await engine.dispose()


asyncio.run(main())
