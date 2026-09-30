"use client";
import { AppNav } from "@/components/shared/app-nav";
import { useParams } from "next/navigation";
import ThreadSidebar from "@/features/chat/components/thread-sidebar";
import { ThreadsProvider } from "@/features/chat/threads-context";
export default function ChatLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const params = useParams<{ threadId: string }>();
  const activeThreadId =
    typeof params.threadId === "string" ? params.threadId : undefined;
  return (
    <ThreadsProvider>
      <div className="flex flex-col h-screen">
        <AppNav />
        <div className="flex-1 min-h-0 flex">
          <ThreadSidebar activeThreadId={activeThreadId} />
          <div className="flex-1 min-w-0 flex flex-col">{children}</div>
        </div>
      </div>
    </ThreadsProvider>
  );
}
