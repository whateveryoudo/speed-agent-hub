"use client";
import { type Message, messageText } from "@/features/chat/api/conversations";
import { cn } from "@/lib/utils";
import { useEffect, useRef } from "react";
export function MessageList({ messages }: { messages: Message[] }) {
  const bottomRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);
  if (messages.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
        还没有消息呢，发一条试试
      </div>
    );
  }
  return (
    <div className="flex flex-col flex-1 min-h-0 space-y-3 p-4 overflow-y-auto">
      {messages.map((m) => (
        <div
          key={m.id}
          className={cn(
            "max-w-[85%] min-w-[100px] rounded-lg p-3",
            m.role === "user"
              ? "ml-auto bg-primary text-primary-foreground"
              : "mr-auto bg-muted",
          )}
        >
          <div className="whitespace-pre-wrap">
            {messageText(m)}
          </div>
        </div>
      ))}
      <div ref={bottomRef}></div>
    </div>
  );
}
