export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfter?: number;
}

export interface RateLimiterOptions {
  windowMs?: number;
  max?: number;
  now?: () => number;
}

export class InMemoryRateLimiter {
  private hits = new Map<string, { count: number; resetAt: number }>();
  private readonly windowMs: number;
  private readonly max: number;
  private readonly now: () => number;

  constructor(options: RateLimiterOptions = {}) {
    this.windowMs = options.windowMs ?? 60000;
    this.max = options.max ?? 20;
    this.now = options.now ?? Date.now;
  }

  check(key: string): RateLimitResult {
    const now = this.now();
    const windowStart = Math.floor(now / this.windowMs) * this.windowMs;
    const resetAt = windowStart + this.windowMs;
    let entry = this.hits.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt };
      this.hits.set(key, entry);
    }
    if (entry.count >= this.max) {
      return {
        allowed: false,
        limit: this.max,
        remaining: 0,
        retryAfter: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
      };
    }
    entry.count++;
    return {
      allowed: true,
      limit: this.max,
      remaining: Math.max(0, this.max - entry.count),
    };
  }
}

interface UpstashConfig {
  url: string;
  token: string;
}

function getUpstashConfig(
  env: Record<string, string | undefined> = process.env
): UpstashConfig | null {
  const url = env.UPSTASH_REDIS_REST_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ""), token };
}

export class RateLimiter {
  private memory: InMemoryRateLimiter;
  private upstash: UpstashConfig | null;
  private windowMs: number;
  private max: number;

  constructor(
    options: RateLimiterOptions & { env?: Record<string, string | undefined> } = {}
  ) {
    this.windowMs = options.windowMs ?? 60000;
    this.max = options.max ?? 20;
    this.memory = new InMemoryRateLimiter(options);
    this.upstash = getUpstashConfig(options.env ?? process.env);
  }

  async check(key: string): Promise<RateLimitResult> {
    if (!this.upstash) {
      return this.memory.check(key);
    }
    try {
      return await this.checkUpstash(key);
    } catch {
      console.warn("[ratelimit] shared store unavailable; falling back to per-instance limiter");
      return this.memory.check(key);
    }
  }

  private async checkUpstash(key: string): Promise<RateLimitResult> {
    if (!this.upstash) throw new Error("upstash not configured");
    const redisKey = `karun-chat-rl:${key}`;
    const windowSeconds = Math.max(1, Math.ceil(this.windowMs / 1000));
    const res = await fetch(`${this.upstash.url}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.upstash.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", redisKey],
        ["EXPIRE", redisKey, windowSeconds, "NX"],
      ]),
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) throw new Error("upstash request failed");
    const data = (await res.json()) as Array<{ result?: number }>;
    const count = data?.[0]?.result ?? 0;
    if (count > this.max) {
      return {
        allowed: false,
        limit: this.max,
        remaining: 0,
        retryAfter: windowSeconds,
      };
    }
    return {
      allowed: true,
      limit: this.max,
      remaining: Math.max(0, this.max - count),
    };
  }
}

export const chatRateLimiter = new RateLimiter();
const memoryFallbackLimiter = new InMemoryRateLimiter();

export function rateLimit(key: string): RateLimitResult {
  return memoryFallbackLimiter.check(key);
}
