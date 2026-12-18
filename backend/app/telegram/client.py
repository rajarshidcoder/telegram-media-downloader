"""The single Telethon client shared by the whole app (one session => one process, uvicorn --workers 1)."""

import asyncio
import logging

from telethon import TelegramClient
from telethon.errors import SessionPasswordNeededError
from telethon.sessions import StringSession

from app.core.db import SessionLocal
from app.settings import service as settings

log = logging.getLogger(__name__)

class TelegramNotReady(Exception):
    """Raised when Telegram is not configured or the account is not logged in."""


class TelegramManager:
    def __init__(self) -> None:
        self.client: TelegramClient | None = None
        self._phone: str | None = None
        self._phone_code_hash: str | None = None
        self._warm_lock = asyncio.Lock()

    async def start(self) -> None:
        async with SessionLocal() as db:
            creds = await settings.telegram_credentials(db)
            session = await settings.get_value(db, settings.TG_SESSION)
        if creds:
            # more patient than the defaults: big files hit slow Telegram data centres
            self.client = TelegramClient(StringSession(session), *creds, request_retries=10, retry_delay=2)
            try:
                await self.client.connect()
            except OSError as e:  # keep the app up; Telethon reconnects on the next request
                log.warning("Telegram connect failed: %s", e)

    async def stop(self) -> None:
        if self.client:
            await self.client.disconnect()
            self.client = None

    async def restart(self) -> None:
        await self.stop()
        await self.start()

    async def status(self) -> dict:
        if not self.client:
            return {"configured": False, "authorized": False, "me": None}
        if not await self.client.is_user_authorized():
            return {"configured": True, "authorized": False, "me": None}
        me = await self.client.get_me()
        name = " ".join(filter(None, [me.first_name, me.last_name]))
        return {"configured": True, "authorized": True, "me": {"name": name, "username": me.username, "phone": me.phone}}

    async def ready(self) -> TelegramClient:
        """The logged-in client, or TelegramNotReady."""
        if not self.client:
            raise TelegramNotReady("Telegram API id/hash are not set (Settings → Telegram)")
        if not await self.client.is_user_authorized():
            raise TelegramNotReady("Telegram account is not logged in (Settings → Telegram)")
        return self.client

    async def entity(self, chat_id: int):
        """Input entity for a chat id; the StringSession has no entity cache after a restart, so warm it once."""
        client = await self.ready()
        try:
            return await client.get_input_entity(chat_id)
        except ValueError:
            async with self._warm_lock:  # many thumbnail requests may arrive at once
                try:
                    return await client.get_input_entity(chat_id)
                except ValueError:
                    await client.get_dialogs()
            return await client.get_input_entity(chat_id)

    # --- Login flow: phone -> code -> (2FA password) ---

    async def send_code(self, phone: str) -> None:
        if not self.client:
            raise TelegramNotReady("Telegram API id/hash are not set")
        sent = await self.client.send_code_request(phone)
        self._phone, self._phone_code_hash = phone, sent.phone_code_hash

    async def sign_in_code(self, code: str) -> bool:
        """Returns True when the account has 2FA and needs the password step."""
        if not self.client or not self._phone:
            raise TelegramNotReady("Request a login code first")
        try:
            await self.client.sign_in(self._phone, code, phone_code_hash=self._phone_code_hash)
        except SessionPasswordNeededError:
            return True
        await self._save_session()
        return False

    async def sign_in_password(self, password: str) -> None:
        if not self.client:
            raise TelegramNotReady("Request a login code first")
        await self.client.sign_in(password=password)
        await self._save_session()

    async def log_out(self) -> None:
        if self.client:
            await self.client.log_out()
        async with SessionLocal() as db:
            await settings.set_value(db, settings.TG_SESSION, None)
            await db.commit()
        await self.restart()

    async def _save_session(self) -> None:
        self._phone = self._phone_code_hash = None
        async with SessionLocal() as db:
            await settings.set_value(db, settings.TG_SESSION, self.client.session.save())
            await db.commit()


telegram = TelegramManager()
