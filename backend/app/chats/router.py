from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.chats.models import SelectedChat
from app.core.db import get_db
from app.core.security import current_user

router = APIRouter(prefix="/api/chats", tags=["chats"], dependencies=[Depends(current_user)])


class ChatIO(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    chat_id: int
    title: str
    kind: str


@router.get("", response_model=list[ChatIO])
async def list_chats(db: AsyncSession = Depends(get_db)):
    return (await db.scalars(select(SelectedChat).order_by(SelectedChat.title))).all()


@router.post("", response_model=ChatIO, status_code=201)
async def add_chat(body: ChatIO, db: AsyncSession = Depends(get_db)):
    row = await db.merge(SelectedChat(**body.model_dump()))
    await db.commit()
    return row


@router.delete("/{chat_id}", status_code=204)
async def remove_chat(chat_id: int, db: AsyncSession = Depends(get_db)):
    await db.execute(delete(SelectedChat).where(SelectedChat.chat_id == chat_id))
    await db.commit()
