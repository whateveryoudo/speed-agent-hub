from sqlalchemy.ext.asyncio import AsyncSession
from speed_agent.conversations.models import Thread
from speed_agent.conversations.models import Message
from speed_agent.conversations.schemas import ThreadCreate, MessageCreate
import uuid
from sqlalchemy import select, func


class ThreadRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def list(self) -> list[Thread]:
        result = await self.db.execute(
            select(Thread).order_by(Thread.created_at.desc())
        )
        return list(result.scalars().all())

    async def create(self, thread: ThreadCreate) -> Thread:
        self.db.add(thread)
        await self.db.flush()
        await self.db.refresh(thread)
        return thread

    async def get(self, thread_id: uuid.UUID) -> Thread | None:
        return await self.db.get(Thread, thread_id)

    async def delete(self, thread: Thread) -> None:
        await self.db.delete(thread)


class MessageRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create(self, message: MessageCreate) -> Message:
        self.db.add(message)
        await self.db.flush()
        await self.db.refresh(message)
        return message

    async def list_by_thread(self, thread_id: uuid.UUID) -> list[Message]:
        result = await self.db.execute(
            select(Message)
            .where(Message.thread_id == thread_id)
            .order_by(Message.seq.asc())
        )
        return list(result.scalars().all())

    async def next_seq(self, thread_id: uuid.UUID) -> int:
        result = await self.db.execute(
            select(func.coalesce(func.max(Message.seq), 0)).where(
                Message.thread_id == thread_id
            )
        )
        return int(result.scalar_one()) + 1
