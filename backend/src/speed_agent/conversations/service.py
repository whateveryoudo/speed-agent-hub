from __future__ import annotations

from speed_agent.conversations.repository import ThreadRepository, MessageRepository
from speed_agent.agents.repository import AgentRepository
from speed_agent.conversations.schemas import ThreadCreate, MessageCreate, TextPart
from sqlalchemy.ext.asyncio import AsyncSession
import uuid
from speed_agent.conversations.models import Thread, Message
from fastapi import HTTPException, status


class ConversationService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.thread_repository = ThreadRepository(db)
        self.message_repository = MessageRepository(db)
        self.agent_repository = AgentRepository(db)

    async def create_thread(self, data: ThreadCreate) -> Thread:
        agent = await self.agent_repository.get(data.agent_id)
        if agent is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Agent not found"
            )
        thread = Thread(agent_id=data.agent_id, title=data.title)
        created = await self.thread_repository.create(thread)
        await self.db.commit()
        await self.db.refresh(created)
        return created

    async def list_threads(self) -> list[Thread]:
        return await self.thread_repository.list()

    async def get_thread(self, thread_id: uuid.UUID) -> Thread | None:
        thread = await self.thread_repository.get(thread_id)
        if thread is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Thread not found"
            )
        return thread

    async def delete_thread(self, thread_id: uuid.UUID) -> None:
        thread = await self.get_thread(thread_id)
        await self.thread_repository.delete(thread)
        await self.db.commit()

    def _title_from_parts(self, parts: list[dict]) -> str | None:
        for part in parts:
            if part.get("type") == "text" and part.get("text"):
                text = str(part["text"]).strip()
                return text[:50] if text else None
        return None

    async def add_user_message(
        self, thread_id: uuid.UUID, data: MessageCreate
    ) -> Message:
        thread = await self.get_thread(thread_id)
        if data.parts:
            parts = [part.model_dump(mode="json") for part in data.parts]
        elif data.text:
            parts = [TextPart(text=data.text).model_dump(mode="json")]
        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No parts or text provided",
            )
        seq = await self.message_repository.next_seq(thread_id)
        message = Message(thread_id=thread.id, seq=seq, role="user", parts=parts)
        created = await self.message_repository.create(message)
        thread.title = thread.title or self._title_from_parts(parts)
        await self.db.commit()
        await self.db.refresh(created)
        return created

    async def list_messages(self, thread_id: uuid.UUID) -> list[Message]:
        await self.get_thread(thread_id)
        return await self.message_repository.list_by_thread(thread_id)

    async def delete_thread(self, thread_id: uuid.UUID) -> None:
        thread = await self.get_thread(thread_id)
        await self.thread_repository.delete(thread)
        await self.db.commit()

    async def get_message(self, message_id: uuid.UUID) -> Message | None:
        message = await self.message_repository.get(message_id)
        if message is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Message not found"
            )
        return message
