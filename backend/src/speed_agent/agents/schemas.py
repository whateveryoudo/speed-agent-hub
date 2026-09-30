from __future__ import annotations
from pydantic import BaseModel
from pydantic import Field
import uuid
from datetime import datetime


class AgentBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: str | None = Field(None, min_length=1, max_length=1000)
    system_prompt: str = Field(..., min_length=1, max_length=1000)
    model_provider: str = Field(default="openai")
    model_name: str = Field(default="deepseek-v4-flash-ga-260731", min_length=1, max_length=100)
    temperature: float = Field(default=0.5, ge=0.0, le=1.0)
    max_steps: int = Field(default=10, ge=1)
    enabled_tools: list[str] = Field(default_factory=list)


class AgentCreate(AgentBase):
    pass


class AgentUpdate(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=255)
    description: str | None = Field(None, min_length=1, max_length=1000)
    system_prompt: str | None = Field(None, min_length=1, max_length=1000)
    model_provider: str | None = Field(None)
    model_name: str | None = Field(
        None, min_length=1, max_length=100
    )
    temperature: float | None = Field(None, ge=0.0, le=1.0)
    max_steps: int | None = Field(None, ge=1)
    enabled_tools: list[str] | None = Field(None, min_length=1)


class AgentResponse(AgentBase):
    id: uuid.UUID = Field(...)
    created_at: datetime = Field(default=datetime.now())
    updated_at: datetime = Field(default=datetime.now())
    model_config = {"from_attributes": True}
