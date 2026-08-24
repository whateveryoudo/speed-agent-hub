from speed_agent.agents.models import Agent
from speed_agent.llm.schemas import ChatMessage
from speed_agent.conversations.models import Message


def extract_text(parts: list) -> str:
    texts: list[str] = []
    for part in parts:
        if isinstance(part, dict) and part.get("type") == "text":
            text = part.get("text")
            if text:
                texts.append(str(text))
    return "\n".join(texts)


class ContextBuilder:
    @staticmethod
    def build(*, agent: Agent, history: list[Message]) -> list[ChatMessage]:
        messages: list[ChatMessage] = []
        if agent.system_prompt.strip():
            messages.append(ChatMessage(role="system", content=agent.system_prompt))
        for item in history:
            text = extract_text(item.parts)
            if not text:
                continue
            if item.role not in {"user", "assistant", "system"}:
                continue
            messages.append(ChatMessage(role=item.role, content=text))
        return messages
