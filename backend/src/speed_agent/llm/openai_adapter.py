from speed_agent.llm.gateway import ModelGateway
from speed_agent.llm.schemas import ChatMessage, ChatCompletionResult
from openai import AsyncOpenAI
from speed_agent.core.config import settings
from collections.abc import AsyncIterator


class OpenAICompatibleGateway(ModelGateway):
    def __init__(self, *, model: str, temperature: float = 0.7) -> None:
        self.model = model
        self.temperature = temperature
        self.client = AsyncOpenAI(
            api_key=settings.openai_api_key, base_url=settings.openai_base_url
        )

    async def complete(self, messages: list[ChatMessage]) -> ChatCompletionResult:
        response = await self.client.chat.completions.create(
            model=self.model,
            temperature=self.temperature,
            messages=[m.model_dump() for m in messages],
        )
        return ChatCompletionResult(
            content=response.choices[0].message.content or "",
            prompt_tokens=response.usage.prompt_tokens if response.usage else None,
            completion_tokens=(
                response.usage.completion_tokens if response.usage else None
            ),
        )

    async def stream(self, messages: list[ChatMessage]) -> AsyncIterator[str]:
        stream = await self.client.chat.completions.create(
            model=self.model,
            temperature=self.temperature,
            messages=[m.model_dump() for m in messages],
            stream=True,
        )
        async for chunk in stream:
            delta = (
                chunk.choices[0].delta.content if chunk.choices[0].delta.content else ""
            )
            if delta:
                yield delta
