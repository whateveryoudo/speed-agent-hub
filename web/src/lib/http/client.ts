import { HttpError } from "./error";

import { type QueryParams, appendQueryParams } from "./query";

export type ResponseParser = "auto" | "json" | "text" | "blob" | "arrayBuffer";

export interface HttpClientOptions {
  baseUrl: string;
  timeoutMs?: number;
  defaultHeaders?: HeadersInit;
  credentials?: RequestCredentials;

  getAccessToken?: () => string | null | Promise<string | null>;
  onUnauthorized?: (error: HttpError) => void;
  onError?: (error: HttpError) => void;
}

export interface HttpRequestOptions extends Omit<
  RequestInit,
  "body" | "method" | "headers"
> {
  headers?: HeadersInit;
  body?: unknown;
  query?: QueryParams;
  auth?: boolean;
  silent?: boolean;
  timeoutMs?: number;
  next?: {
    revalidate?: number | false;
    tags?: string[];
  };

  parseAs?: ResponseParser;
}

export interface HttpClient {
  request<T>(
    method: string,
    path: string,
    options: HttpRequestOptions,
  ): Promise<T>;
  get<T>(path: string, options?: Omit<HttpRequestOptions, "body">): Promise<T>;
  post<T>(
    path: string,
    body?: unknown,
    options?: Omit<HttpRequestOptions, "body">,
  ): Promise<T>;
  put<T>(
    path: string,
    body?: unknown,
    options?: Omit<HttpRequestOptions, "body">,
  ): Promise<T>;
  delete<T>(path: string, options?: HttpRequestOptions): Promise<T>;
  patch<T>(
    path: string,
    body?: unknown,
    options?: Omit<HttpRequestOptions, "body">,
  ): Promise<T>;
}

function createURL(baseUrl: string, path: string): URL {
  const normalizedBaseUrl = `${baseUrl.replace(/\/$/, "")}/`;
  const normalizedPath = path.replace(/^\/+/, "");
  return new URL(normalizedPath, normalizedBaseUrl);
}

function isBodyInit(body: unknown): body is BodyInit {
  return (
    typeof body === "string" ||
    body instanceof Blob ||
    body instanceof ArrayBuffer ||
    body instanceof FormData ||
    body instanceof URLSearchParams ||
    ArrayBuffer.isView(body)
  );
}

function serializeBody(body: unknown, headers: Headers): BodyInit | undefined {
  if (body === undefined || body === null) {
    return undefined;
  }

  if (isBodyInit(body)) {
    return body;
  }
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  return JSON.stringify(body);
}

async function parseResponse(
  response: Response,
  parseAs: ResponseParser,
): Promise<unknown> {
  if (
    response.status === 204 ||
    response.headers.get("Content-Length") === "0"
  ) {
    return undefined;
  }

  if (parseAs === "text") {
    return response.text();
  }

  if (parseAs === "blob") {
    return response.blob();
  }

  if (parseAs === "arrayBuffer") {
    return response.arrayBuffer();
  }
  if (parseAs === "json") {
    return response.json();
  }

  const contentType = response.headers.get("Content-Type")?.toLowerCase() ?? "";
  if (contentType.includes("application/json")) {
    return response.json();
  }
  if (contentType.includes("text/plain")) {
    return response.text();
  }

  return response.text();
}

function getErrorMessage(body: unknown, response: Response): string {
  if (typeof body === "string" && body.trim()) {
    return body;
  }

  if (body && typeof body === "object") {
    const data = body as Record<string, unknown>;

    if (typeof data.message === "string") {
      return data.message;
    }

    if (typeof data.detail === "string") {
      return data.detail;
    }
    if (typeof data.error === "string") {
      return data.error;
    }
  }

  return response.statusText || `Request failed with status ${response.status}`;
}

export function createHttpClient(clientOptions: HttpClientOptions): HttpClient {
  const defaultTimeoutMs = clientOptions.timeoutMs ?? 30_000;

  async function request<T>(
    method: string,
    path: string,
    options: HttpRequestOptions = {},
  ): Promise<T> {
    const url = appendQueryParams(
      createURL(clientOptions.baseUrl, path),
      options.query ?? {},
    );
    const headers = new Headers(clientOptions.defaultHeaders);
    const requestHeaders = new Headers(options.headers);
    requestHeaders.forEach((value, key) => {
      headers.set(key, value);
    });

    if (options.auth !== false && clientOptions.getAccessToken) {
      const token = await clientOptions.getAccessToken();
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
    }

    const controller = new AbortController();

    const timeoutMs = options.timeoutMs ?? defaultTimeoutMs;
    let timedOut = false;
    const timeoutId = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);

    const externalSignal = options.signal;

    const abortFromExternalSignal = () => {
      controller.abort(externalSignal?.reason);
    };

    if (externalSignal) {
      if (externalSignal.aborted) {
        abortFromExternalSignal();
      } else {
        externalSignal.addEventListener("abort", abortFromExternalSignal, {
          once: true,
        });
      }
    }
    const {
      query: _query,
      body,
      timeoutMs: _timeoutMs,
      parseAs: _parseAs,
      auth: _auth,
      next,
      silent,
      ...requestInit
    } = options;
    try {
      const response = await fetch(url, {
        ...requestInit,
        method,
        headers,
        credentials:
          options.credentials ?? clientOptions.credentials ?? "same-origin",
        body: serializeBody(options.body, headers),
        signal: controller.signal,
        ...(typeof window === "undefined" && next ? { next } : {}),
      });

      const responseBody = await parseResponse(
        response,
        options.parseAs ?? "auto",
      );

      if (!response.ok) {
        const data =
          responseBody && typeof responseBody === "object"
            ? (responseBody as Record<string, unknown>)
            : undefined;

        const error = new HttpError(getErrorMessage(responseBody, response), {
          status: response.status,
          statusText: response.statusText,
          url: response.url,
          code: typeof data?.code === "string" ? data.code : undefined,
          details: responseBody,
        });

        if (!silent) {
          if (response.status === 401) {
            clientOptions.onUnauthorized?.(error);
          }
          clientOptions.onError?.(error);
        }

        throw error;
      }

      return responseBody as T;
    } catch (error) {
      if (error instanceof HttpError) {
        throw error;
      }
      if (error instanceof DOMException && error.name === "AbortError") {
        if (timedOut) {
          throw new HttpError(`Request timed out after ${timeoutMs}ms`, {
            status: 0,
            statusText: "Timeout",
            url: url.toString(),
            code: "TIMEOUT",
          });
        }
        throw new HttpError(`Request aborted: ${url.toString()}`, {
          status: 0,
          statusText: "Aborted",
          url: url.toString(),
          code: "ABORTED",
        });
      }
      throw error;
    } finally {
      clearTimeout(timeoutId);

      externalSignal?.removeEventListener("abort", abortFromExternalSignal);
    }
  }

  return {
    request,
    get<T>(path: string, options?: Omit<HttpRequestOptions, "body">) {
      return request<T>("GET", path, options);
    },
    post<T>(
      path: string,
      body?: unknown,
      options?: Omit<HttpRequestOptions, "body">,
    ) {
      return request<T>("POST", path, {
        ...options,
        body,
      });
    },
    put<T>(
      path: string,
      body?: unknown,
      options?: Omit<HttpRequestOptions, "body">,
    ) {
      return request<T>("PUT", path, {
        ...options,
        body,
      });
    },
    delete<T>(path: string, options?: HttpRequestOptions) {
      return request<T>("DELETE", path, {
        ...options,
      });
    },
    patch<T>(
      path: string,
      body?: unknown,
      options?: Omit<HttpRequestOptions, "body">,
    ) {
      return request<T>("PATCH", path, {
        ...options,
        body,
      });
    },
  };
}
