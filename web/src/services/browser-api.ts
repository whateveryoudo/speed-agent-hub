import "client-only";
import { createHttpClient } from "@/lib/http";

const baseUrl =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000/api/v1";

export const browserApi = createHttpClient({
  baseUrl,
  timeoutMs: 30_000,
  defaultHeaders: {
    Accept: "application/json",
  },

  getAccessToken: () => {
    if (typeof window === "undefined") {
      return null;
    }
    return window.localStorage.getItem("access_token");
  },
  onUnauthorized: (error) => {
    console.warn("Unauthorized request", error);
  },
  onError: (error) => {
    if (error?.status === 401) {
      return
    }
    console.error("Request error", error);
  },
});
