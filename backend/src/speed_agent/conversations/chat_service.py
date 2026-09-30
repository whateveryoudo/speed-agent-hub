from speed_agent.llm.schemas import ChatMessage, ChatCompletionResult
from speed_agent.llm.gateway import ModelGateway
import uuid
from speed_agent.runs.schemas import ChatRequest
from speed_agent.conversations.repository import MessageRepository, ThreadRepository
from speed_agent.agents.repository import AgentRepository
from speed_agent.conversations.models import Message
from speed_agent.conversations.schemas import TextPart
from speed_agent.runs.models import AgentRun
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status
from datetime import datetime, timezone
from collections.abc import AsyncIterator
from speed_agent.runs.events import (
    RunEvent,
    RunStartedEvent,
    TextDeltaEvent,
    RunCompletedEvent,
    RunFailedEvent,
)
from speed_agent.runs.enums import RunStatus
from speed_agent.runs.repository import RunRepository
from speed_agent.llm.openai_adapter import OpenAICompatibleGateway
import time
from speed_agent.agents.models import Agent
from speed_agent.agent_runtime.context_builder import ContextBuilder


class ChatService:
    def __init__(self, db: AsyncSession, gateway: ModelGateway | None = None) -> None:
        self.db = db
        self.gateway = gateway
        self.thread_repository = ThreadRepository(db)
        self.agent_repository = AgentRepository(db)
        self.message_repository = MessageRepository(db)
        self.runs_repository = RunRepository(db)

    def _build_gateway(self, agent: Agent) -> ModelGateway:
        if self.gateway is not None:
            return self.gateway
        return OpenAICompatibleGateway(
            model=agent.model_name,
            temperature=agent.temperature,
        )

    async def chat(
        self, *, thread_id: uuid.UUID, data: ChatRequest
    ) -> ChatCompletionResult:
        thread = await self.thread_repository.get(thread_id)
        if thread is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Thread not found"
            )

        agent = await self.agent_repository.get(thread.agent_id)
        if agent is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Agent not found"
            )

        user_parts = [TextPart(text=data.text).model_dump(mode="json")]
        user_seq = await self.message_repository.next_seq(thread_id)
        user_message = Message(
            thread_id=thread_id,
            seq=user_seq,
            role="user",
            parts=user_parts,
        )
        await self.message_repository.create(user_message)
        if not thread.title:
            thread.title = data.text[:50]

        run = AgentRun(
            thread_id=thread_id,
            input_message_id=user_message.id,
            output_message_id=None,
            model_provider=agent.model_provider,
            model_name=agent.model_name,
            status=RunStatus.RUNNING.value,
        )
        await self.runs_repository.create(run)
        started = time.perf_counter()
        gateway = self._build_gateway(agent)
        try:
            history = await self.message_repository.list_by_thread(thread_id)
            llm_message = ContextBuilder.build(agent=agent, history=history)
            print(llm_message)
            # 拿到大模型的回复
            result = await gateway.complete(llm_message)
            # 保存大模型的回复
            assistant_seq = await self.message_repository.next_seq(thread_id)
            assistant_message = Message(
                thread_id=thread_id,
                seq=assistant_seq,
                role="assistant",
                parts=[{"type": "text", "text": result.content}],
            )
            await self.message_repository.create(assistant_message)

            run.status = RunStatus.COMPLETED.value
            run.output_message_id = assistant_message.id
            run.prompt_tokens = result.prompt_tokens
            run.completion_tokens = result.completion_tokens
            run.latency_ms = int((time.perf_counter() - started) * 1000)

            run.completed_at = datetime.now(timezone.utc)
            await self.db.commit()
            await self.db.refresh(user_message)
            await self.db.refresh(assistant_message)
            await self.db.refresh(run)
            from speed_agent.runs.schemas import ChatResponse as CR

            return CR(
                run=run, user_message=user_message, assistant_message=assistant_message
            )

        except Exception as e:
            run.status = RunStatus.FAILED.value
            run.error_message = str(e)
            run.latency_ms = int((time.perf_counter() - started) * 1000)
            run.completed_at = datetime.now(timezone.utc)
            await self.db.commit()
            await self.db.refresh(run)
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Model call failed: {str(e)}",
            ) from e

    async def chat_stream(
        self, *, thread_id: uuid.UUID, data: ChatRequest
    ) -> AsyncIterator[RunEvent]:
        """Stream chat events"""
        thread = await self.thread_repository.get(thread_id)
        if thread is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Thread not found"
            )

        agent = await self.agent_repository.get(thread.agent_id)
        if agent is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Agent not found"
            )

        user_parts = [TextPart(text=data.text).model_dump(mode="json")]
        user_seq = await self.message_repository.next_seq(thread_id)
        user_message = Message(
            thread_id=thread_id,
            seq=user_seq,
            role="user",
            parts=user_parts,
        )
        await self.message_repository.create(user_message)
        if not thread.title:
            thread.title = data.text[:50]

        run = AgentRun(
            thread_id=thread_id,
            input_message_id=user_message.id,
            output_message_id=None,
            model_provider=agent.model_provider,
            model_name=agent.model_name,
            status=RunStatus.RUNNING.value,
        )
        await self.runs_repository.create(run)
        await self.db.commit()
        yield RunStartedEvent(
            run_id=run.id,
            thread_id=thread_id,
            user_message_id=user_message.id,
        )
        started = time.perf_counter()
        gateway = self._build_gateway(agent)
        chunks: list[str] = []
        try:
            history = await self.message_repository.list_by_thread(thread_id)
            llm_message = ContextBuilder.build(agent=agent, history=history)
            print(llm_message)
            # 拿到大模型的回复
            async for delta in gateway.stream(llm_message):
                chunks.append(delta)
                yield TextDeltaEvent(delta=delta)
            content = "".join(chunks)
            # 保存大模型的回复
            assistant_seq = await self.message_repository.next_seq(thread_id)
            assistant_message = Message(
                thread_id=thread_id,
                seq=assistant_seq,
                role="assistant",
                parts=[{"type": "text", "text": content}],
            )
            await self.message_repository.create(assistant_message)

            run.status = RunStatus.COMPLETED.value
            run.output_message_id = assistant_message.id
            run.latency_ms = int((time.perf_counter() - started) * 1000)
            run.completed_at = datetime.now(timezone.utc)
            await self.db.commit()
            yield RunCompletedEvent(
                run_id=run.id,
                assistant_message_id=assistant_message.id,
                latency_ms=run.latency_ms,
            )

        except Exception as e:
            run.status = RunStatus.FAILED.value
            run.error_message = str(e)
            run.latency_ms = int((time.perf_counter() - started) * 1000)
            run.completed_at = datetime.now(timezone.utc)
            await self.db.commit()
            yield RunFailedEvent(
                run_id=run.id,
                error=str(e),
            )
