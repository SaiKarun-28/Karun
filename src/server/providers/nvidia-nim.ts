import {
  LLMProvider,
  LLMRequest,
  NormalizedResponse,
  ProviderHealth,
  ProviderError,
  classifyHttpStatus,
  classifyProviderError,
  assertUsableResponseText,
} from "./contract";

export interface OpenAICompatibleAdapterOptions {
  apiKey?: string;
  baseUrl?: string;
  model?: string;
}

const HEALTH_TIMEOUT_MS = 5000;

export abstract class OpenAICompatibleAdapter implements LLMProvider {
  protected apiKey: string;
  protected baseUrl: string;
  protected model: string;
  protected providerName: string;

  constructor(
    options: OpenAICompatibleAdapterOptions = {},
    providerName: string = "openai-compatible",
    defaultBaseUrl: string = ""
  ) {
    this.providerName = providerName;
    this.apiKey = options.apiKey ?? "";
    this.baseUrl = (options.baseUrl ?? defaultBaseUrl).replace(/\/+$/, "");
    this.model = options.model ?? "";
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey && this.model);
  }

  async generate(request: LLMRequest): Promise<NormalizedResponse> {
    if (!this.isConfigured()) {
      throw new ProviderError(this.providerName, "not_configured", `${this.providerName} is not configured`, false);
    }
    const start = Date.now();
    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          messages: [
            { role: "system", content: request.systemPrompt },
            ...(request.history ?? []).map((turn) => ({ role: turn.role, content: turn.content })),
            { role: "user", content: request.message },
          ],
          temperature: request.temperature ?? 0.3,
          max_tokens: request.maxTokens ?? 512,
        }),
        signal: request.signal,
      });
    } catch (err: unknown) {
      const { transient } = classifyProviderError(err);
      throw new ProviderError(this.providerName, "provider_error", `${this.providerName} request failed`, transient);
    }
    if (!res.ok) {
      const { transient } = classifyHttpStatus(res.status);
      throw new ProviderError(
        this.providerName,
        String(res.status),
        `${this.providerName} error: HTTP ${res.status}`,
        transient,
        res.status
      );
    }
    let data: unknown;
    try {
      data = await res.json();
    } catch {
      throw new ProviderError(this.providerName, "malformed_response", `${this.providerName} returned malformed output`, false);
    }
    const record = data as {
      choices?: Array<{ message?: { content?: unknown }; finish_reason?: string }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
    } | null;
    const rawText = record?.choices?.[0]?.message?.content;
    const text = assertUsableResponseText(this.providerName, rawText);
    return {
      text,
      provider: this.providerName,
      model: this.model,
      finishReason: record?.choices?.[0]?.finish_reason,
      usage: record?.usage
        ? {
            promptTokens: record.usage.prompt_tokens,
            completionTokens: record.usage.completion_tokens,
            totalTokens: record.usage.total_tokens,
          }
        : undefined,
      durationMs: Date.now() - start,
    };
  }

  async healthCheck(): Promise<ProviderHealth> {
    const start = Date.now();
    if (!this.isConfigured()) {
      return { provider: this.providerName, healthy: false, error: "not configured" };
    }
    try {
      const res = await fetch(`${this.baseUrl}/models`, {
        headers: { Authorization: `Bearer ${this.apiKey}` },
        signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS),
      });
      return {
        provider: this.providerName,
        healthy: res.ok,
        latencyMs: Date.now() - start,
        error: res.ok ? undefined : `HTTP ${res.status}`,
      };
    } catch {
      return {
        provider: this.providerName,
        healthy: false,
        latencyMs: Date.now() - start,
        error: "health check failed",
      };
    }
  }
}

export class NVIDIANIMAdapter extends OpenAICompatibleAdapter {
  constructor(options: OpenAICompatibleAdapterOptions = {}) {
    super(
      {
        apiKey: options.apiKey ?? process.env.NVIDIA_NIM_API_KEY ?? "",
        baseUrl: options.baseUrl ?? process.env.NVIDIA_NIM_BASE_URL,
        model: options.model ?? process.env.NVIDIA_NIM_MODEL ?? "",
      },
      "nvidia-nim",
      "https://integrate.api.nvidia.com/v1"
    );
  }
}
