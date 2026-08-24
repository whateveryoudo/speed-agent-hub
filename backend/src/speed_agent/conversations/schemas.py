from ast import arguments
from locale import strcoll
from typing import Annotated, Literal
from unittest.mock import Base
from pydantic import BaseModel, Field
import uuid
from datetime import datetime


class TextPart(BaseModel):
    type: Literal["text"] = "text"
    text: str


class ImagePart(BaseModel):
    type: Literal["image"] = "image"
    file_id: uuid.UUID


class FilePart(BaseModel):
    type: Literal["file"] = "file"
    file_id: uuid.UUID


class ToolCallPart(BaseModel):
    type: Literal["tool_call"] = "tool_call"
    tool_call_id: uuid.UUID
    name: str
    arguments: dict = Field(default_factory=dict)


class ToolResultPart(BaseModel):
    type: Literal["tool_result"] = "tool_result"
    tool_call_id: str
    content: str
    is_error: bool = False


ContentPart = Annotated[
    TextPart | ImagePart | FilePart | ToolCallPart | ToolResultPart,
    Field(discriminator="type"),
]


class ThreadCreate(BaseModel):
    agent_id: uuid.UUID
    title: str | None = Field(default=None, max_length=255)


class ThreadResponse(BaseModel):
    id: uuid.UUID
    title: str | None
    agent_id: uuid.UUID
    created_at: datetime
    updated_at: datetime
    model_config = {"from_attributes": True}


class MessageCreate(BaseModel):
    text: str | None = Field(default=None, min_length=1)
    parts: list[ContentPart] | None = None


class MessageResponse(BaseModel):
    id: uuid.UUID
    thread_id: uuid.UUID
    seq: int
    role: str
    parts: list[dict]
    created_at: datetime
    model_config = {"from_attributes": True}
