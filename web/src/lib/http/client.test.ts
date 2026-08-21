import { vi, afterEach, expect, it, describe } from "vitest";
import { createHttpClient } from "./client";
function mockFetch(
  handler: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>,
) {
  vi.stubGlobal("fetch", vi.fn(handler));
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("createHttpClient", () => {
  it("appends query params", async () => {
    mockFetch(async (input) => {
      const url = String(input);
      expect(url).toContain("q=hello");
      expect(url).toContain("tags=a");
      expect(url).toContain("tags=b");
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: {
          "Content-Type": "application/json",
        },
      });
    });
    const client = createHttpClient({
      baseUrl: "http://127.0.0.1:8000/api/v1",
    });
    await client.get("/health", { query: { q: "hello", tags: ["a", "b"] } });
  });
});
