"use client";
import { AppNav } from "@/components/shared/app-nav";
import { Input, Button, Textarea } from "@/components/ui";
import { useState, useEffect } from "react";
import {
  type Agent,
  createAgent,
  listAgents,
} from "@/features/agents/api/agents";
import { isHttpError } from "@/lib/http";
export default function AgentsPage() {
  const [agentName, setAgentName] = useState("测试智能体");
  const [modelName, setModelName] = useState("deepseek-v4-flash-ga-260731");
  const [systemPrompt, setSystemPrompt] = useState("你是一个很有用的助手");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [agents, setAgents] = useState<Agent[]>([]);
  async function refresh() {
    setAgents(await listAgents());
  }
  async function onCreateAgent() {
    if (!agentName.trim()) {
      setError("Agent Name is required");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await createAgent({
        name: agentName,
        description: "from agents page",
        model_name: modelName,
        system_prompt: systemPrompt,
        enabled_tools: [],
        max_steps: 8,
        temperature: 0.5,
      });
      await refresh();
    } catch (error) {
      setError(isHttpError(error) ? error.message : "创建 Agent 失败");
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    refresh().catch((error) => {
      setError(isHttpError(error) ? error.message : "获取 Agents 失败");
    });
  }, []);
  return (
    <div className="flex min-h-screen flex-col">
      <AppNav />
      <main className="mx-auto grid w-full max-w-5xl gap-6 p-4 md:grid-cols-[320px_1fr]">
        <section className="space-y-4 rounded-lg border border-border p-4">
          <h1 className="text-sm font-semibold">创建 Agent</h1>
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
          <Button onClick={onCreateAgent} loading={busy} disabled={busy}>
            创建
          </Button>
          {error ? (
            <div className="text-xs text-destructive">{error}</div>
          ) : null}
        </section>
        <section className="space-y-4 rounded-lg border border-border p-4">
          <h2 className="text-sm mb-3 font-semibold">Agents 列表</h2>
          <div className="space-y-2 max-h-[400px] overflow-y-auto">
            {agents.map((agent) => (
              <div
                key={agent.id}
                className="rounded-md border border-border p-3 text-sm"
              >
                <div className="font-medium">{agent.name}</div>
                <div className="text-xs text-muted-foreground">
                  {agent.model_provider} / {agent.model_name}
                </div>
                <p className="text-xs mt-2 line-clamp-3 text-muted-foreground">
                  {agent.system_prompt}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
