export interface HttpErrorOptions {
  status: number;
  statusText: string;
  url: string;
  code?: string;
  details?: unknown;
}

export class HttpError extends Error {
  readonly status: number;
  readonly statusText: string;
  readonly url: string;
  readonly code?: string;
  readonly details?: unknown;

  constructor(message: string, options: HttpErrorOptions) {
    super(message);
    this.name = "HttpError";
    this.status = options.status;
    this.statusText = options.statusText;
    this.url = options.url;
    this.code = options.code;
    this.details = options.details;
  }
}

export function isHttpError(error: unknown): error is HttpError {
  return error instanceof HttpError;
}
