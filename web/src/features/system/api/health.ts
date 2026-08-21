import { serverApi } from "@/services/server-api";

export interface HealthResponse {
  status: string;
  app_name: string;
  app_version: string;
  debug: boolean;
  api_prefix: string;
  core_origins: string[];
}

export function getHealth(): Promise<HealthResponse> {
  return serverApi.get<HealthResponse>("/health", {
    cache: "no-store",
    auth: false,
  });
}
