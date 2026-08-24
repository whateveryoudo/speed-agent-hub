from pydantic import BaseModel

class ChatMessage(BaseModel):
    role: str
    content: str

class ChatCompletionResult(BaseModel):
    content: str
    prompt_tokens: int | None = None
    completion_tokens: int | None = None