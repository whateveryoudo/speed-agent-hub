"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { createThread } from "@/features/chat/api/conversations";
import { type Agent, listAgents } from "@/features/agents/api/agents";
import { Button, Select } from "@/components/ui";
import { isHttpError } from "@/lib/http";
import { useRouter } from "next/navigation";
import { useThreads } from "@/features/chat/threads-context";
type Props = {
  activeThreadId?: string;
};
export default function ThreadSidebar({ activeThreadId }: Props) {
  const router = useRouter();
  const { threads, refreshThreads } = useThreads();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [agentId, setAgentId] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const showError = (error: unknown) => {
    setError(
      isHttpError(error)
        ? error.message
        : error instanceof Error
          ? error.message
          : "未知错误",
    );
  };

  useEffect(() => {
    listAgents()
      .then((agentsList) => {
        setAgents(agentsList);
        setAgentId((prev) => prev || agentsList[0]?.id || "");
      })
      .catch((error) => {
        showError(isHttpError(error) ? error.message : "获取 Agent 失败");
      });
  }, []);

  async function onCreateThread() {
    if (!agentId) {
      setError("请先创建或选择 Agent");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const thread = await createThread(agentId);
      await refreshThreads();
      router.push(`/chat/${thread.id}`);
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
    }
  }
  return (
    <aside className="flex shrink-0 w-64 bg-background border-r border-border flex-col shrink-0">
      <div className="space-y-2 p-3 border-b border-border">
        <div className="text-xs text-muted-foreground">新建对话</div>
        <Select value={agentId} onChange={(e) => setAgentId(e.target.value)}>
          <option value="">请选择 Agent</option>
          {agents.map((agent) => (
            <option key={agent.id} value={agent.id}>
              {agent.name}
            </option>
          ))}
        </Select>
        <Button className="w-full" loading={busy} onClick={onCreateThread}>
          新对话
        </Button>
        {error ? <div className="text-xs text-destructive">{error}</div> : null}
      </div>
      <div className="flex-1 overflow-y-auto p-2">
        {threads.length === 0 ? (
          <p className="px-2 py-4 text-xs text-muted-foreground">暂无会话</p>
        ) : (
          threads.map((thread) => (
            <Link
              key={thread.id}
              className={cn(
                "px-2 py-2 rounded-md hover:bg-muted text-sm block mb-1",
                thread.id === activeThreadId ? "bg-muted" : "",
              )}
              href={`/chat/${thread.id}`}
            >
              <div className="truncate">{thread.title || "未命名对话"}</div>
              <div className="text-xs text-muted-foreground text-[10px]">
                {thread.id.slice(0, 8)}
              </div>
            </Link>
          ))
        )}
      </div>
    </aside>
  );
}
