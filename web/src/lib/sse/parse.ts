export type SseHandler = {
  onEvent: (event: string, data: unknown) => void;
  onError?: (error: Error) => void;
};

export async function readSseStream(
  response: Response,
  handler: SseHandler,
  signal?: AbortSignal,
): Promise<void> {
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `SSE failed: ${response.status}`);
  }
  if (!response.body) {
    throw new Error(`SSE response has no body`);
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    while (true) {
      if (signal && signal.aborted) {
        await reader.cancel();
        break;
      }
      const { done, value } = await reader.read();
      if (done) {
        break;
      }

      const text = decoder.decode(value, { stream: true });
      buffer += text;
      const parts = buffer.split("\n\n");
      buffer = parts.pop() || "";
      for (const part of parts) {
        const lines = part.split("\n");
        let event = "message";
        const dataLines: string[] = [];
        for (const line of lines) {
          if (line.startsWith("event:")) {
            event = line.substring(6).trim();
          } else if (line.startsWith("data:")) {
            dataLines.push(line.substring(5).trim());
          }
        }
        if (dataLines.length === 0) {
          continue;
        }
        const raw = dataLines.join("\n");
        try {
          const data = JSON.parse(raw);
          handler.onEvent(event, data);
        } catch {
          handler.onEvent(event, raw);
        }
      }
    }
  } catch (error) {
    handler.onError?.(error instanceof Error ? error : new Error(String(error)));
    throw error;
  }
}
