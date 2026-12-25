import {
  LLMProvider,
  NormalizedResponse,
  LLMRequest,
  ProviderError,
  classifyProviderError,
  assertUsableResponseText,
} from "./contract";

const PROVIDER_PRIORITY: string[] = ["gemini", "nvidia-nim", "groq"];

export interface RouterConfig {
  timeoutMs: number;
  maxRetries: number;
  backoffMs: number;
  deadlineMs: number;
  cooldownMs: number;
}

export const DEFAULT_ROUTER_CONFIG: RouterConfig = {
  timeoutMs: 30000,
  maxRetries: 2,
  backoffMs: 1000,
  deadlineMs: 60000,
  cooldownMs: 60000,
};

const COOLDOWN_THRESHOLD = 3;

function parsePositiveInt(value: string | undefined, fallback: number): number {
  const parsed = value === undefined ? NaN : Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

export function getRouterConfigFromEnv(
  env: Record<string, string | undefined> = process.env
): RouterConfig {
  return {
    timeoutMs: Math.max(
      100,
      parsePositiveInt(env.LLM_REQUEST_TIMEOUT_MS, DEFAULT_ROUTER_CONFIG.timeoutMs)
    ),
    maxRetries: Math.min(
      5,
      parsePositiveInt(env.LLM_MAX_RETRIES, DEFAULT_ROUTER_CONFIG.maxRetries)
    ),
    backoffMs: parsePositiveInt(
      env.LLM_RETRY_BACKOFF_MS,
      DEFAULT_ROUTER_CONFIG.backoffMs
    ),
    deadlineMs: Math.max(
      100,
      parsePositiveInt(env.LLM_OVERALL_DEADLINE_MS, DEFAULT_ROUTER_CONFIG.deadlineMs)
    ),
    cooldownMs: DEFAULT_ROUTER_CONFIG.cooldownMs,
  };
}

interface ProviderState {
  provider: LLMProvider;
  name: string;
  healthy: boolean;
  cooldownUntil: number;
  consecutiveFailures: number;
}

export class FailoverRouter {
  private providers: Map<string, ProviderState> = new Map();
  private order: string[] = [];
  private config: RouterConfig;

  constructor(
    adapters: Record<string, LLMProvider>,
    config: Partial<RouterConfig> = {}
  ) {
    this.config = { ...getRouterConfigFromEnv(), ...config };
    PROVIDER_PRIORITY.forEach((name) => {
      if (adapters[name]) {
        this.providers.set(name, {
          provider: adapters[name],
          name,
          healthy: true,
          cooldownUntil: 0,
          consecutiveFailures: 0,
        });
        this.order.push(name);
      }
    });
  }

  async generate(
    request: LLMRequest
  ): Promise<NormalizedResponse & { router: { provider: string; attempts: number } }> {
    const start = Date.now();
    const deadlineAt = start + this.config.deadlineMs;
    let attempts = 0;

    const deadlineExceeded = () =>
      new ProviderError("router", "deadline_exceeded", "Overall request deadline exceeded", false);

    for (const name of this.order) {
      const state = this.providers.get(name);
      if (!state) continue;
      if (!state.healthy && Date.now() < state.cooldownUntil) continue;

      let retriesUsed = 0;
      for (;;) {
        if (Date.now() >= deadlineAt || request.signal?.aborted) {
          throw deadlineExceeded();
        }
        attempts++;
        try {
          const remainingMs = deadlineAt - Date.now();
          const attemptTimeoutMs = Math.min(this.config.timeoutMs, remainingMs);
          const response = await this.callWithTimeout(
            state.provider,
            request,
            name,
            attemptTimeoutMs
          );
          const text = assertUsableResponseText(name, response?.text);
          state.consecutiveFailures = 0;
          state.healthy = true;
          return {
            ...response,
            text,
            router: { provider: name, attempts },
          };
        } catch (err: unknown) {
          const { errorClass, transient } = classifyProviderError(err);
          const isValidation = errorClass === "validation";

          if (Date.now() >= deadlineAt) {
            throw deadlineExceeded();
          }

          const canRetry =
            transient &&
            !isValidation &&
            retriesUsed < this.config.maxRetries &&
            !request.signal?.aborted;

          if (!canRetry) {
            state.consecutiveFailures++;
            if (state.consecutiveFailures >= COOLDOWN_THRESHOLD) {
              state.healthy = false;
              state.cooldownUntil = Date.now() + this.config.cooldownMs;
            }
            break;
          }

          retriesUsed++;
          const backoff = this.config.backoffMs * 2 ** (retriesUsed - 1);
          const slept = await this.sleep(backoff, deadlineAt, request.signal);
          if (!slept) {
            throw deadlineExceeded();
          }
        }
      }
    }

    throw new ProviderError(
      "router",
      "all_providers_failed",
      "All providers failed",
      false
    );
  }

  async healthCheckAll(): Promise<Array<{ provider: string; healthy: boolean; latencyMs?: number; error?: string }>> {
    const results = await Promise.all(
      this.order.map(async (name) => {
        const state = this.providers.get(name);
        if (!state) return { provider: name, healthy: false, error: "not found" };
        const health = await state.provider.healthCheck();
        state.healthy = health.healthy;
        if (health.healthy) state.consecutiveFailures = 0;
        return { provider: name, healthy: health.healthy, latencyMs: health.latencyMs, error: health.error };
      })
    );
    return results;
  }

  hasAnyConfigured(): boolean {
    return this.order.some((name) => this.providers.get(name)?.provider.isConfigured());
  }

  getProviderState(name: string): { consecutiveFailures: number; healthy: boolean; cooldownUntil: number } | undefined {
    const state = this.providers.get(name);
    if (!state) return undefined;
    return {
      consecutiveFailures: state.consecutiveFailures,
      healthy: state.healthy,
      cooldownUntil: state.cooldownUntil,
    };
  }

  private async callWithTimeout(
    provider: LLMProvider,
    request: LLMRequest,
    providerName: string,
    timeoutMs: number
  ): Promise<NormalizedResponse> {
    const controller = new AbortController();
    const onExternalAbort = () => controller.abort(request.signal?.reason);
    request.signal?.addEventListener("abort", onExternalAbort, { once: true });

    let timer: NodeJS.Timeout | undefined;
    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(
          new ProviderError(providerName, "timeout", `Provider timeout after ${timeoutMs}ms`, true)
        );
      }, timeoutMs);
    });

    try {
      return await Promise.race([
        provider.generate({ ...request, signal: controller.signal }),
        timeoutPromise,
      ]);
    } finally {
      if (timer) clearTimeout(timer);
      request.signal?.removeEventListener("abort", onExternalAbort);
    }
  }

  private sleep(ms: number, deadlineAt: number, signal?: AbortSignal): Promise<boolean> {
    if (ms <= 0) return Promise.resolve(Date.now() < deadlineAt);
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        cleanup();
        resolve(Date.now() < deadlineAt && !signal?.aborted);
      }, ms);
      const onAbort = () => {
        cleanup();
        resolve(false);
      };
      const cleanup = () => {
        clearTimeout(timer);
        signal?.removeEventListener("abort", onAbort);
      };
      if (signal) {
        if (signal.aborted) {
          cleanup();
          resolve(false);
          return;
        }
        signal.addEventListener("abort", onAbort, { once: true });
      }
    });
  }
}
