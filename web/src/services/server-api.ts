import "server-only";
import { createHttpClient } from "@/lib/http";

const baseUrl = process.env.API_BASE_URL ?? "http://127.0.0.1:8000/api/v1";

export const serverApi = createHttpClient({
  baseUrl,
  timeoutMs: 30_000,
  defaultHeaders: {
    Accept: "application/json",
  },
});
