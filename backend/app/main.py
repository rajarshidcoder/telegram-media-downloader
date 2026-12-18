import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from telethon.errors import RPCError

from app.auth.router import router as auth_router
from app.auth.service import sync_admin_password
from app.chats.router import router as chats_router
from app.core.db import SessionLocal
from app.downloads.router import router as downloads_router
from app.downloads.worker import worker
from app.settings.router import router as settings_router
from app.telegram.client import TelegramNotReady, telegram
from app.telegram.router import router as telegram_router

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")


@asynccontextmanager
async def lifespan(_: FastAPI):
    async with SessionLocal() as db:
        await sync_admin_password(db)
    await telegram.start()
    await worker.start()
    yield
    await worker.stop()
    await telegram.stop()


app = FastAPI(title="TeleMedia", lifespan=lifespan, docs_url="/api/docs", openapi_url="/api/openapi.json")

for r in (auth_router, settings_router, telegram_router, chats_router, downloads_router):
    app.include_router(r)


@app.exception_handler(TelegramNotReady)
async def telegram_not_ready(_: Request, exc: TelegramNotReady):
    return JSONResponse({"detail": str(exc)}, status_code=409)


@app.exception_handler(RPCError)
async def telegram_rpc_error(_: Request, exc: RPCError):
    # e.g. invalid login code, flood wait, private channel
    return JSONResponse({"detail": f"Telegram: {exc}"}, status_code=400)


@app.get("/api/health")
async def health():
    return {"ok": True}
