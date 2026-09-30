"use client";
import { useEffect, useState, useCallback } from "react";
import {
  listMessages,
  type Message,
  type Thread,
  listThreads,
  createThread,
  chat,
  messageText,
} from "@/features/chat/api/conversations";
import {
  listAgents,
  type Agent,
  createAgent,
} from "@/features/agents/api/agents";
import { Button, Input, Textarea, Select } from "@/components/ui";
import { isHttpError } from "@/lib/http";
export default function PlaygroundPage() {
  const [agentName, setAgentName] = useState("测试智能体");
  const [modelName, setModelName] = useState("deepseek-v4-flash-ga-260731");
  const [systemPrompt, setSystemPrompt] = useState("You are a helpful assistant.");
  const [input, setInput] = useState("");
  const [threadId, setThreadId] = useState<string>("");
  const [agents, setAgents] = useState<Agent[]>([]);
  const [agentId, setAgentId] = useState<string>("");
  const [lastRun, setLastRun] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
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
  const refreshMessages = useCallback(
    async (id: string) => {
      if (!id) {
        setMessages([]);
        return;
      }
      setMessages(await listMessages(id));
    },
    [threadId],
  );
  const refreshThreads = useCallback(async () => {
    setThreads(await listThreads());
  }, []);
  const refreshAgents = useCallback(async () => {
    const data = await listAgents();
    setAgents(data);
    setAgentId((prev) => prev || data[0]?.id || "");
  }, []);
  useEffect(() => {
    (async () => {
      try {
        await Promise.all([refreshAgents(), refreshThreads()]);
      } catch (error) {
        showError(error);
      }
    })();
  }, [refreshAgents, refreshThreads]);
  useEffect(() => {
    if (!threadId) return;
    refreshMessages(threadId).catch(showError);
  }, [threadId, refreshMessages]);

  async function onCreateAgent() {
    try {
      setBusy(true);
      setError(null);
      const agent = await createAgent({
        name: agentName,
        description: "playground",
        model_name: modelName,
        system_prompt: systemPrompt,
        enabled_tools: [],
        max_steps: 8,
        temperature: 0.5,
      });
      await refreshAgents();
      setAgentId(agent.id);
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
    }
  }
  async function onCreateThread() {
    if (!agentId) {
      setError("请先创建 Agent");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const thread = await createThread(agentId);
      await refreshThreads();
      setThreadId(thread.id);
      setMessages([]);
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
    }
  }
  async function onSend() {
    const text = input.trim();
    if (!text || !threadId) {
      return;
    }
    setBusy(true);
    setError(null);
    setLastRun(null);
    try {
      const res = await chat(threadId, text);
      setInput("");
      setLastRun(
        `run=${res.run.id} status=${res.run.status} latency=${res.run.latency_ms}ms`,
      );
      await refreshMessages(threadId);
      await refreshThreads();
    } catch (error) {
      showError(error);
      await refreshMessages(threadId).catch(() => undefined);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="mx-auto grid min-h-screen max-w-6xl gap-4 p-4 md:grid-cols-[280px_1fr]">
      <aside className="space-y-4 rounded-lg border border-border p-3">
        <h1 className="text-2xl font-bold">Playground</h1>
        <section className="space-y-2">
          <div className="text-xs text-muted-foreground">1.Agent</div>
          <Input
            value={agentName}
            onChange={(e) => setAgentName(e.target.value)}
            type="text"
            placeholder="Agent Name"
          />
          <Input
            value={modelName}
            onChange={(e) => setModelName(e.target.value)}
            type="text"
            placeholder="Model Name"
          ></Input>
          <Textarea
            value={systemPrompt}
            onChange={(e) => setSystemPrompt(e.target.value)}
            rows={3}
            placeholder="System Prompt"
          ></Textarea>
        </section>
        <Button onClick={onCreateAgent} loading={busy}>
          创建Agent
        </Button>
        <Select value={agentId} onChange={(e) => setAgentId(e.target.value)}>
          <option value="">选择 Agent</option>
          {agents.map((agent) => (
            <option key={agent.id} value={agent.id}>
              {agent.name}
            </option>
          ))}
        </Select>
        <section className="space-y-4 rounded-lg border border-border p-3">
          <div className="text-xs text-muted-foreground">2.Thread</div>
          <Button onClick={onCreateThread} loading={busy}>
            创建Thread
          </Button>
          <Select
            value={threadId}
            onChange={(e) => setThreadId(e.target.value)}
          >
            <option value="">选择 Thread</option>
            {threads.map((t) => (
              <option key={t.id} value={t.id}>
                {(t.title || "未命名").slice(0, 24)} · {t.id.slice(0, 8)}
              </option>
            ))}
          </Select>
        </section>
      </aside>
      <section className="min-h-[70vh] flex flex-col rounded-lg border border-border">
        <div className="border-b border-border px-3 py-2 text-xs text-muted-foreground">
          3.Chat {threadId ? `.${threadId.slice(0, 8)}` : "未选择 Thread"}
          {lastRun ? `· ${lastRun}` : ""}
        </div>
        <div className="flex-1 space-y-3 overflow-auto p-3">
          {messages.length === 0 ? (
            <div className="text-center text-muted-foreground">
              创建好Thread后发送一条消息
            </div>
          ) : (
            messages.map((m) => (
              <div key={m.id}>
                <div
                  className={
                    m.role === "user"
                      ? "ml-8 rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground"
                      : "mr-8 rounded-md bg-muted px-3 py-2 text-sm"
                  }
                >
                  <div className="mb-1 text-[10px] uppercase opacity-50">
                    {m.role} · {m.seq}
                  </div>
                  <div className="whitespace-pre-wrap">
                    {messageText(m) || JSON.stringify(m, null, 2)}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
        <div className="flex gap-2 border-t border-border p-3">
          <Textarea
            value={input}
            rows={2}
            placeholder="Message"
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void onSend();
              }
            }}
          />
          <Button
            onClick={() => void onSend()}
            loading={busy}
            className="self-end shrink-0"
          >
            发送
          </Button>
        </div>
        {error ? (
          <p className="border-t border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
            {error}
          </p>
        ) : null}
      </section>
    </main>
  );
}
