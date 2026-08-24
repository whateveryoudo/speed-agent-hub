from typing import Protocol
from speed_agent.llm.schemas import ChatMessage, ChatCompletionResult


class ModelGateway(Protocol):
    async def complete(self, messages: list[ChatMessage]) -> ChatCompletionResult: ...
