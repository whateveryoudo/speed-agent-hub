import { browserApi } from "@/services/browser-api";

export interface Agent {
  id: string;
  name: string;
  description: string | null;
  system_prompt: string;
  model_provider: string;
  model_name: string;
  temperature: number;
  max_steps: number;
  enabled_tools: string[];
}

export interface AgentCreate {
  name: string;
  description?: string | null;
  temperature?: number;
  system_prompt?: string;
  model_provider?: string;
  model_name?: string;
  max_steps?: number;
  enabled_tools?: string[];
}

export function createAgent(body: AgentCreate) {
  return browserApi.post<Agent>("/agents", body, { auth: false });
}

export function listAgents() {
  return browserApi.get<Agent[]>("/agents", { auth: false });
}

export function getAgent(agentId: string) {
  return browserApi.get<Agent>(`/agents/${agentId}`, { auth: false });
}
