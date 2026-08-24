from __future__ import annotations
from pydantic import BaseModel, Field
from speed_agent.conversations.schemas import MessageResponse
import uuid
from datetime import datetime


class ChatRequest(BaseModel):
    text: str = Field(min_length=1)


class RunResponse(BaseModel):
    id: uuid.UUID
    thread_id: uuid.UUID
    status: str
    error_message: str | None
    input_message_id: uuid.UUID | None
    output_message_id: uuid.UUID | None
    model_provider: str
    model_name: str
    prompt_tokens: int | None
    completion_tokens: int | None
    latency_ms: int | None
    completed_at: datetime | None
    created_at: datetime

    model_config = {"from_attributes": True}


class ChatResponse(BaseModel):
    run: RunResponse
    user_message: MessageResponse
    assistant_message: MessageResponse | None = None
