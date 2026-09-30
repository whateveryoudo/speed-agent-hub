from sqlalchemy import Integer, String, Text, Float, DateTime, UniqueConstraint
from speed_agent.core.db import Base
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import mapped_column, Mapped
from datetime import datetime
from sqlalchemy.sql import func
import uuid


class Agent(Base):
    __tablename__ = "agents"
    __table_args__ = (UniqueConstraint("name", name="uix_agent_name"),)
    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    system_prompt: Mapped[str] = mapped_column(Text, nullable=False)
    model_provider: Mapped[str] = mapped_column(
        String(100), default="openai", nullable=False
    )
    model_name: Mapped[str] = mapped_column(
        String(100), default="deepseek-v4-flash-ga-260731", nullable=False
    )
    temperature: Mapped[float] = mapped_column(Float, default=0.5, nullable=False)
    max_steps: Mapped[int] = mapped_column(Integer, default=10, nullable=False)
    enabled_tools: Mapped[list[str]] = mapped_column(JSONB, default=[], nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        onupdate=func.now(),
        nullable=False,
        server_default=func.now()
    )
