from fastapi import APIRouter, status, Depends
from speed_agent.conversations.schemas import (
    ThreadCreate,
    ThreadResponse,
    MessageCreate,
    MessageResponse,
)
from speed_agent.runs.schemas import ChatRequest, ChatResponse
from speed_agent.conversations.service import ConversationService
from speed_agent.conversations.chat_service import ChatService
from sqlalchemy.ext.asyncio import AsyncSession
from speed_agent.core.db import get_db
from speed_agent.runs.events import sse_pack
from fastapi.responses import StreamingResponse
import uuid

router = APIRouter(prefix="/conversations", tags=["conversations"])


@router.post("", response_model=ThreadResponse, status_code=status.HTTP_201_CREATED)
async def create_thread(
    data: ThreadCreate, db: AsyncSession = Depends(get_db)
) -> ThreadResponse:
    conversation_service = ConversationService(db)
    return await conversation_service.create_thread(data)


@router.get("", response_model=list[ThreadResponse])
async def list_threads(db: AsyncSession = Depends(get_db)) -> list[ThreadResponse]:
    conversation_service = ConversationService(db)
    return await conversation_service.list_threads()


@router.get("/{thread_id}", response_model=ThreadResponse)
async def get_thread(
    thread_id: uuid.UUID, db: AsyncSession = Depends(get_db)
) -> ThreadResponse:
    conversation_service = ConversationService(db)
    return await conversation_service.get_thread(thread_id)


@router.delete("/{thread_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_thread(
    thread_id: uuid.UUID, db: AsyncSession = Depends(get_db)
) -> None:
    conversation_service = ConversationService(db)
    await conversation_service.delete_thread(thread_id)


@router.get("/{thread_id}/messages", response_model=list[MessageResponse])
async def list_messages(
    thread_id: uuid.UUID, db: AsyncSession = Depends(get_db)
) -> list[MessageResponse]:
    conversation_service = ConversationService(db)
    return await conversation_service.list_messages(thread_id)


@router.post(
    "/{thread_id}/messages",
    response_model=MessageResponse,
    status_code=status.HTTP_201_CREATED,
)
async def add_message(
    thread_id: uuid.UUID, data: MessageCreate, db: AsyncSession = Depends(get_db)
) -> MessageResponse:
    conversation_service = ConversationService(db)
    return await conversation_service.add_user_message(thread_id, data)


@router.post(
    "/{thread_id}/chat",
    response_model=ChatResponse,
    status_code=status.HTTP_201_CREATED,
)
async def chat(
    thread_id: uuid.UUID, data: ChatRequest, db: AsyncSession = Depends(get_db)
) -> ChatResponse:
    chat_service = ChatService(db)
    return await chat_service.chat(thread_id=thread_id, data=data)


@router.post(
    "/{thread_id}/chat/stream",
)
async def chat_stream(
    thread_id: uuid.UUID, data: ChatRequest, db: AsyncSession = Depends(get_db)
):
    chat_service = ChatService(db)

    async def event_generator():
        async for event in chat_service.chat_stream(thread_id=thread_id, data=data):
            yield sse_pack(event)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
