from typing import Protocol
from collections.abc import AsyncIterator
from speed_agent.llm.schemas import ChatMessage, ChatCompletionResult


class ModelGateway(Protocol):
    async def complete(self, messages: list[ChatMessage]) -> ChatCompletionResult: ...
    async def stream(self, messages: list[ChatMessage]) -> AsyncIterator[str]: 
        """Yield text delta"""
        ...