"use client";
import { chatStream, Message } from "@/features/chat/api/conversations";
import { useParams } from "next/navigation";
import { MessageList } from "@/features/chat/components/message-list";
import { useEffect, useRef, useState } from "react";
import { listMessages } from "@/features/chat/api/conversations";
import { isHttpError } from "@/lib/http";
import { ChatComposer } from "@/features/chat/components/chat-composer";
import { useThreads } from "@/features/chat/threads-context";
export default function ChatThreadPage() {
  const params = useParams<{ threadId: string }>();
  const threadId = params.threadId;
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { refreshThreads } = useThreads();
  async function loadMessages() {
    const messages = await listMessages(threadId);
    setMessages(messages);
  }
  useEffect(() => {
    setError(null);
    loadMessages().catch((e) => {
      setError(isHttpError(e) ? e.message : "获取数据失败");
    });
  }, [threadId]);
  async function onSend() {
    const text = input.trim();
    if (!text || !threadId) {
      return;
    }
    setBusy(true);
    setError(null);
    setInput("");
    const tempUserId = `temp-user-${Date.now()}`;
    const temAssistantId = `temp-assistant-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      {
        id: tempUserId,
        thread_id: threadId,
        seq: prev.length + 1,
        role: "user",
        parts: [{ text, type: "text" }],
        created_at: new Date().toISOString(),
      },
      {
        id: temAssistantId,
        thread_id: threadId,
        seq: prev.length + 2,
        role: "assistant",
        parts: [{ text: "...", type: "text" }],
        created_at: new Date().toISOString(),
      },
    ]);
    try {
      await chatStream(threadId, text, {
        onTextDelta(delta) {
          setMessages((prev) =>
            prev.map((message) =>
              message.id === temAssistantId
                ? {
                    ...message,
                    parts: [
                      {
                        type: "text",
                        text: String(message.parts[0].text ?? "") + delta,
                      },
                    ],
                  }
                : message,
            ),
          );
        },
        onRunFailed(data) {
          setError(data.error);
        },
      });
      setMessages(await listMessages(threadId));
      // 拉一次会话列表（更新标题）
      await refreshThreads();
    } catch (error) {
      setError(isHttpError(error) ? error.message : "发送消息失败");
      await loadMessages().catch(() => undefined);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="border-b border-border px-4 py-2 text-xs text-muted-foreground">
        Thread · {threadId}
      </div>
      <MessageList messages={messages}></MessageList>
      {error ? (
        <div className="border-t border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {error}
        </div>
      ) : null}

      <ChatComposer
        value={input}
        onChange={setInput}
        onSend={onSend}
        busy={busy}
      ></ChatComposer>
    </>
  );
}
