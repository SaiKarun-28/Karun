export interface NormalizedResponse {
  text: string;
  provider: string;
  model: string;
  finishReason?: string;
  usage?: { promptTokens?: number; completionTokens?: number; totalTokens?: number };
  durationMs: number;
}

export interface ProviderHealth {
  provider: string;
  healthy: boolean;
  latencyMs?: number;
  error?: string;
}

export interface ChatHistoryTurn {
  role: "user" | "assistant";
  content: string;
}

export interface LLMRequest {
  message: string;
  systemPrompt: string;
  temperature?: number;
  maxTokens?: number;
  /** Bounded prior conversation turns (already validated/sanitized by caller). */
  history?: ChatHistoryTurn[];
  /** Aborts the in-flight provider request on timeout/deadline. */
  signal?: AbortSignal;
}

export interface LLMProvider {
  generate(request: LLMRequest): Promise<NormalizedResponse>;
  healthCheck(): Promise<ProviderHealth>;
  /** True when credentials and model ID are configured (no network call). */
  isConfigured(): boolean;
}

export class ProviderError extends Error {
  constructor(
    public provider: string,
    public code: string,
    message: string,
    public transient: boolean = false,
    public statusCode?: number
  ) {
    super(message);
    this.name = "ProviderError";
  }
}

export type ErrorClass = "transient" | "permanent" | "validation";

const TRANSIENT_STATUSES = new Set([408, 425, 429, 500, 502, 503, 504]);
const PERMANENT_STATUSES = new Set([400, 401, 403, 404, 410, 422]);

export function classifyHttpStatus(status: number): { errorClass: ErrorClass; transient: boolean } {
  if (TRANSIENT_STATUSES.has(status)) {
    return { errorClass: "transient", transient: true };
  }
  if (PERMANENT_STATUSES.has(status)) {
    return { errorClass: "permanent", transient: false };
  }
  if (status >= 500) {
    return { errorClass: "transient", transient: true };
  }
  return { errorClass: "permanent", transient: false };
}

function extractStatus(err: unknown): number | undefined {
  if (!err || typeof err !== "object") return undefined;
  const record = err as Record<string, unknown>;
  for (const key of ["statusCode", "status"]) {
    const value = record[key];
    if (typeof value === "number") return value;
    if (typeof value === "string" && /^\d{3}$/.test(value)) return Number(value);
  }
  if (typeof record.code === "string" && /^\d{3}$/.test(record.code)) {
    return Number(record.code);
  }
  return undefined;
}

export function classifyProviderError(err: unknown): {
  errorClass: ErrorClass;
  transient: boolean;
  statusCode?: number;
} {
  if (err instanceof ProviderError) {
    if (err.code === "empty_response" || err.code === "malformed_response") {
      return { errorClass: "validation", transient: false, statusCode: err.statusCode };
    }
    const byStatus = err.statusCode !== undefined ? classifyHttpStatus(err.statusCode) : undefined;
    // Explicit transient flag set by the adapter wins; status is the fallback.
    if (byStatus && err.transient === byStatus.transient) {
      return { ...byStatus, statusCode: err.statusCode };
    }
    return {
      errorClass: err.transient ? "transient" : "permanent",
      transient: err.transient,
      statusCode: err.statusCode,
    };
  }

  if (err && typeof err === "object") {
    const record = err as Record<string, unknown>;
    if (typeof record.transient === "boolean") {
      return {
        errorClass: record.transient ? "transient" : "permanent",
        transient: record.transient,
        statusCode: extractStatus(err),
      };
    }
    const status = extractStatus(err);
    if (status !== undefined) {
      return { ...classifyHttpStatus(status), statusCode: status };
    }
    const name = typeof record.name === "string" ? record.name : "";
    if (name === "AbortError" || name === "TimeoutError") {
      return { errorClass: "transient", transient: true };
    }
  }

  if (err instanceof Error) {
    const msg = err.message.toLowerCase();
    if (msg.includes("abort") || msg.includes("timeout") || msg.includes("timed out")) {
      return { errorClass: "transient", transient: true };
    }
    if (msg.includes("fetch failed") || msg.includes("network") || msg.includes("econnreset")) {
      return { errorClass: "transient", transient: true };
    }
    if (/429|rate limit|too many requests/.test(msg)) {
      return { errorClass: "transient", transient: true };
    }
  }

  return { errorClass: "permanent", transient: false };
}

export function classifyError(
  err: unknown
): { errorClass: ErrorClass; transient: boolean } {
  const { errorClass, transient } = classifyProviderError(err);
  return { errorClass, transient };
}

export function assertUsableResponseText(provider: string, text: unknown): string {
  if (typeof text !== "string" || !text.trim()) {
    throw new ProviderError(
      provider,
      "empty_response",
      `${provider} returned empty output`,
      false
    );
  }
  return text.trim();
}
