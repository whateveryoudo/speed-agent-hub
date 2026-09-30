from __future__ import annotations

from pydantic import BaseModel
from typing import Literal, Union
import uuid


class RunStartedEvent(BaseModel):
    type: Literal["run_started"] = "run_started"
    run_id: uuid.UUID
    thread_id: uuid.UUID
    user_message_id: uuid.UUID


class TextDeltaEvent(BaseModel):
    type: Literal["text_delta"] = "text_delta"
    delta: str


class RunCompletedEvent(BaseModel):
    type: Literal["run_completed"] = "run_completed"
    run_id: uuid.UUID
    assistant_message_id: uuid.UUID
    latency_ms: int | None = None


class RunFailedEvent(BaseModel):
    type: Literal["run_failed"] = "run_failed"
    run_id: uuid.UUID | None = None
    error: str


RunEvent = Union[RunStartedEvent, TextDeltaEvent, RunCompletedEvent, RunFailedEvent]


def sse_pack(event: RunEvent) -> str:
    payload = event.model_dump(mode="json")
    event_type = payload.pop("type")
    import json

    return f"event: {event_type}\ndata: {json.dumps(payload, ensure_ascii=False)}\n\n"
