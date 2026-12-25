import { GoogleGenerativeAI } from "@google/generative-ai";
import {
  LLMProvider,
  LLMRequest,
  NormalizedResponse,
  ProviderHealth,
  ProviderError,
  classifyProviderError,
  assertUsableResponseText,
} from "./contract";

export interface GeminiAdapterOptions {
  apiKey?: string;
  model?: string;
}

const HEALTH_TIMEOUT_MS = 5000;

export class GeminiAdapter implements LLMProvider {
  private client: GoogleGenerativeAI | null = null;
  private model: string;
  private apiKey: string;

  constructor(options: GeminiAdapterOptions = {}) {
    this.apiKey = options.apiKey ?? process.env.GEMINI_API_KEY ?? "";
    this.model = options.model ?? process.env.GEMINI_MODEL ?? "";
    if (this.apiKey) {
      this.client = new GoogleGenerativeAI(this.apiKey);
    }
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey && this.model);
  }

  async generate(request: LLMRequest): Promise<NormalizedResponse> {
    if (!this.client || !this.model) {
      throw new ProviderError("gemini", "not_configured", "Gemini is not configured", false);
    }
    const start = Date.now();
    try {
      const model = this.client.getGenerativeModel({
        model: this.model,
        systemInstruction: request.systemPrompt,
        generationConfig: {
          temperature: request.temperature ?? 0.3,
          maxOutputTokens: request.maxTokens ?? 512,
        },
      });
      const contents = [
        ...(request.history ?? []).map((turn) => ({
          role: turn.role === "assistant" ? "model" : "user",
          parts: [{ text: turn.content }],
        })),
        { role: "user", parts: [{ text: request.message }] },
      ];
      const result = await model.generateContent(
        { contents },
        { signal: request.signal }
      );
      let rawText: string;
      try {
        rawText = result.response.text() || "";
      } catch {
        throw new ProviderError("gemini", "malformed_response", "Gemini returned malformed output", false);
      }
      const text = assertUsableResponseText("gemini", rawText);
      return {
        text,
        provider: "gemini",
        model: this.model,
        finishReason: result.response.candidates?.[0]?.finishReason,
        usage: result.response.usageMetadata
          ? {
              promptTokens: result.response.usageMetadata.promptTokenCount,
              completionTokens: result.response.usageMetadata.candidatesTokenCount,
              totalTokens: result.response.usageMetadata.totalTokenCount,
            }
          : undefined,
        durationMs: Date.now() - start,
      };
    } catch (err: unknown) {
      if (err instanceof ProviderError) throw err;
      const { errorClass, transient, statusCode } = classifyProviderError(err);
      throw new ProviderError(
        "gemini",
        errorClass === "validation" ? "malformed_response" : "provider_error",
        "Gemini request failed",
        transient,
        statusCode
      );
    }
  }

  async healthCheck(): Promise<ProviderHealth> {
    const start = Date.now();
    if (!this.isConfigured()) {
      return { provider: "gemini", healthy: false, error: "not configured" };
    }
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(this.apiKey)}`,
        { signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS) }
      );
      return {
        provider: "gemini",
        healthy: res.ok,
        latencyMs: Date.now() - start,
        error: res.ok ? undefined : `HTTP ${res.status}`,
      };
    } catch {
      return {
        provider: "gemini",
        healthy: false,
        latencyMs: Date.now() - start,
        error: "health check failed",
      };
    }
  }
}
