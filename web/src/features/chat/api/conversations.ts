import { browserApi } from "@/services/browser-api";
import { readSseStream } from "@/lib/sse/parse";
export interface Thread {
  id: string;
  title: string | null;
  agent_id: string;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  thread_id: string;
  seq: number;
  role: string;
  parts: Array<Record<string, unknown>>;
  created_at: string;
}

export interface ChatResponse {
  run: {
    id: string;
    status: string;
    error_message: string | null;
    latency_ms: number | null;
  };
  user_message: Message;
  assistant_message: Message | null;
}

export function listThreads() {
  return browserApi.get<Thread[]>("/conversations", { auth: false });
}

export function createThread(agent_id: string, title?: string) {
  return browserApi.post<Thread>(
    "/conversations",
    { agent_id, title: title ?? null },
    { auth: false },
  );
}

export function listMessages(threadId: string) {
  return browserApi.get<Message[]>(`/conversations/${threadId}/messages`, {
    auth: false,
  });
}

export function chat(threadId: string, text: string) {
  return browserApi.post<ChatResponse>(
    `/conversations/${threadId}/chat`,
    { text },
    { auth: false, timeoutMs: 120_000 },
  );
}

export function messageText(message: Message): string {
  return message.parts
    .filter((p) => p.type === "text" && typeof p.text === "string")
    .map((p) => String(p.text))
    .join("\n");
}

export type ChatStreamHandlers = {
  onRunStarted?: (data: {
    run_id: string;
    thread_id: string;
    user_message_id: string;
  }) => void;
  onTextDelta?: (data: string) => void;
  onRunCompleted?: (data: {
    run_id: string;
    assistant_message_id: string;
    latency_ms: number;
  }) => void;
  onRunFailed?: (data: { run_id: string | null; error: string }) => void;
};
const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000/api/v1";

export async function chatStream(
  threadId: string,
  text: string,
  handlers: ChatStreamHandlers,
  signal?: AbortSignal,
) {
  const response = await fetch(
    `${API_BASE}/conversations/${threadId}/chat/stream`,
    {
      method: "POST",
      body: JSON.stringify({ text }),
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
      },
      signal,
    },
  );
  await readSseStream(
    response,
    {
      onEvent: (event, data) => {
        const d = data as Record<string, unknown>;
        if (event === "run_started") {
          handlers.onRunStarted?.(d as never);
        } else if (event === "text_delta" && typeof d.delta === "string") {
          handlers.onTextDelta?.(d.delta);
        } else if (event === "run_completed") {
          handlers.onRunCompleted?.(d as never);
        } else if (event === "run_failed") {
          handlers.onRunFailed?.(d as never);
        }
      },
    },
    signal,
  );
}
