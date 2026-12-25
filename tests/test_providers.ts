import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { FailoverRouter } from "@/server/providers/router";
import {
  LLMProvider,
  NormalizedResponse,
  ProviderError,
  classifyError,
  classifyHttpStatus,
} from "@/server/providers/contract";
import { NVIDIANIMAdapter } from "@/server/providers/nvidia-nim";
import { GroqAdapter } from "@/server/providers/groq";
import { GeminiAdapter } from "@/server/providers/gemini";

const FAST = { maxRetries: 0, backoffMs: 0, timeoutMs: 1000, deadlineMs: 10000 };

function makeAdapter(name: string, shouldFail: boolean, transient: boolean): LLMProvider {
  return {
    generate: async (): Promise<NormalizedResponse> => {
      if (shouldFail) {
        throw new ProviderError(name, "test_error", "provider failure", transient);
      }
      return {
        text: `response from ${name}`,
        provider: name,
        model: "test-model",
        finishReason: "stop",
        durationMs: 10,
      };
    },
    healthCheck: async () => ({ provider: name, healthy: true }),
    isConfigured: () => true,
  };
}

describe("FailoverRouter — provider priority and failover", () => {
  it("returns Gemini success on first attempt", async () => {
    const router = new FailoverRouter(
      {
        gemini: makeAdapter("gemini", false, false),
        "nvidia-nim": makeAdapter("nvidia-nim", true, false),
        groq: makeAdapter("groq", true, false),
      },
      FAST
    );
    const result = await router.generate({ message: "hello", systemPrompt: "sys" });
    assert.strictEqual(result.router.provider, "gemini");
    assert.strictEqual(result.router.attempts, 1);
    assert.strictEqual(result.text, "response from gemini");
  });

  it("fails over to NVIDIA NIM when Gemini fails transiently", async () => {
    const router = new FailoverRouter(
      {
        gemini: makeAdapter("gemini", true, true),
        "nvidia-nim": makeAdapter("nvidia-nim", false, false),
        groq: makeAdapter("groq", true, false),
      },
      FAST
    );
    const result = await router.generate({ message: "hello", systemPrompt: "sys" });
    assert.strictEqual(result.router.provider, "nvidia-nim");
    assert.strictEqual(result.router.attempts, 2);
  });

  it("fails over to Groq when Gemini + NIM both fail (order preserved)", async () => {
    const router = new FailoverRouter(
      {
        gemini: makeAdapter("gemini", true, true),
        "nvidia-nim": makeAdapter("nvidia-nim", true, true),
        groq: makeAdapter("groq", false, false),
      },
      FAST
    );
    const result = await router.generate({ message: "hello", systemPrompt: "sys" });
    assert.strictEqual(result.router.provider, "groq");
    assert.strictEqual(result.router.attempts, 3);
  });

  it("throws all_providers_failed when all providers fail", async () => {
    const router = new FailoverRouter(
      {
        gemini: makeAdapter("gemini", true, false),
        "nvidia-nim": makeAdapter("nvidia-nim", true, false),
        groq: makeAdapter("groq", true, false),
      },
      FAST
    );
    await assert.rejects(
      router.generate({ message: "hello", systemPrompt: "sys" }),
      (err: unknown) => {
        assert.ok(err instanceof ProviderError);
        assert.strictEqual((err as ProviderError).code, "all_providers_failed");
        assert.strictEqual((err as ProviderError).transient, false);
        return true;
      }
    );
  });

  it("does not retry permanent errors", async () => {
    let calls = 0;
    const failingAdapter: LLMProvider = {
      generate: async () => {
        calls++;
        throw new ProviderError("gemini", "401", "invalid credentials", false, 401);
      },
      healthCheck: async () => ({ provider: "gemini", healthy: false }),
      isConfigured: () => true,
    };
    const router = new FailoverRouter(
      { gemini: failingAdapter, "nvidia-nim": makeAdapter("nvidia-nim", false, false) },
      { maxRetries: 2, backoffMs: 0, timeoutMs: 1000, deadlineMs: 10000 }
    );
    const result = await router.generate({ message: "hello", systemPrompt: "sys" });
    assert.strictEqual(result.router.provider, "nvidia-nim");
    assert.strictEqual(calls, 1, "permanent error should not be retried");
  });

  it("retries transient errors a bounded number of times then succeeds", async () => {
    let calls = 0;
    const flaky: LLMProvider = {
      generate: async () => {
        calls++;
        if (calls === 1) throw new ProviderError("gemini", "429", "rate limited", true, 429);
        return { text: "recovered", provider: "gemini", model: "m", durationMs: 1 };
      },
      healthCheck: async () => ({ provider: "gemini", healthy: true }),
      isConfigured: () => true,
    };
    const router = new FailoverRouter(
      { gemini: flaky },
      { maxRetries: 2, backoffMs: 0, timeoutMs: 1000, deadlineMs: 10000 }
    );
    const result = await router.generate({ message: "hi", systemPrompt: "sys" });
    assert.strictEqual(calls, 2);
    assert.strictEqual(result.text, "recovered");
    assert.strictEqual(result.router.attempts, 2);
  });

  it("times out a hanging provider, cancels it via signal, and fails over", async () => {
    let sawAbort = false;
    const hanging: LLMProvider = {
      generate: async (req) => {
        return new Promise<NormalizedResponse>((_resolve, reject) => {
          req.signal?.addEventListener("abort", () => {
            sawAbort = true;
            const err = new Error("aborted");
            err.name = "AbortError";
            reject(err);
          });
        });
      },
      healthCheck: async () => ({ provider: "gemini", healthy: false }),
      isConfigured: () => true,
    };
    const router = new FailoverRouter(
      { gemini: hanging, "nvidia-nim": makeAdapter("nvidia-nim", false, false) },
      { maxRetries: 0, backoffMs: 0, timeoutMs: 30, deadlineMs: 5000 }
    );
    const result = await router.generate({ message: "hi", systemPrompt: "sys" });
    assert.strictEqual(result.router.provider, "nvidia-nim");
    assert.ok(sawAbort, "provider should observe AbortSignal on timeout");
  });

  it("fails over (without same-provider retry) on empty output", async () => {
    let calls = 0;
    const empty: LLMProvider = {
      generate: async () => {
        calls++;
        return { text: "   ", provider: "gemini", model: "m", durationMs: 1 };
      },
      healthCheck: async () => ({ provider: "gemini", healthy: true }),
      isConfigured: () => true,
    };
    const router = new FailoverRouter(
      { gemini: empty, "nvidia-nim": makeAdapter("nvidia-nim", false, false) },
      { maxRetries: 2, backoffMs: 0, timeoutMs: 1000, deadlineMs: 10000 }
    );
    const result = await router.generate({ message: "hi", systemPrompt: "sys" });
    assert.strictEqual(result.router.provider, "nvidia-nim");
    assert.strictEqual(calls, 1);
  });

  it("fails over on malformed (missing-text) output", async () => {
    const malformed = {
      generate: async () => ({} as NormalizedResponse),
      healthCheck: async () => ({ provider: "gemini", healthy: true }),
      isConfigured: () => true,
    } as LLMProvider;
    const router = new FailoverRouter(
      { gemini: malformed, groq: makeAdapter("groq", false, false) },
      FAST
    );
    const result = await router.generate({ message: "hi", systemPrompt: "sys" });
    assert.strictEqual(result.router.provider, "groq");
  });

  it("marks provider unhealthy after 3 consecutive failed requests", async () => {
    const router = new FailoverRouter(
      { groq: makeAdapter("groq", true, false) },
      FAST
    );
    for (let i = 0; i < 3; i++) {
      await assert.rejects(router.generate({ message: "hi", systemPrompt: "sys" }));
    }
    const state = router.getProviderState("groq");
    assert.ok(state);
    assert.strictEqual(state.consecutiveFailures, 3);
    assert.strictEqual(state.healthy, false);
    assert.ok(state.cooldownUntil > Date.now());
  });
});

describe("classifyError() / classifyHttpStatus()", () => {
  it("classifies ProviderError transient as transient", () => {
    const result = classifyError(new ProviderError("gemini", "429", "rate limited", true));
    assert.strictEqual(result.errorClass, "transient");
    assert.strictEqual(result.transient, true);
  });

  it("classifies ProviderError permanent as permanent", () => {
    const result = classifyError(new ProviderError("gemini", "401", "invalid credentials", false));
    assert.strictEqual(result.errorClass, "permanent");
    assert.strictEqual(result.transient, false);
  });

  it("classifies plain {transient, code} objects (duck-typed errors)", () => {
    assert.strictEqual(classifyError({ transient: true, code: "429" }).transient, true);
    assert.strictEqual(classifyError({ transient: false, code: "401" }).transient, false);
  });

  it("classifies HTTP statuses", () => {
    assert.strictEqual(classifyHttpStatus(429).transient, true);
    assert.strictEqual(classifyHttpStatus(503).transient, true);
    assert.strictEqual(classifyHttpStatus(500).transient, true);
    assert.strictEqual(classifyHttpStatus(401).transient, false);
    assert.strictEqual(classifyHttpStatus(400).transient, false);
    assert.strictEqual(classifyHttpStatus(404).transient, false);
  });
});

function stubFetch(handler: (url: string, init?: RequestInit) => unknown) {
  const original = globalThis.fetch;
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    const urlText = String(url);
    calls.push({ url: urlText, init });
    return handler(urlText, init);
  }) as typeof fetch;
  return {
    calls,
    restore: () => {
      globalThis.fetch = original;
    },
  };
}

function jsonResponse(status: number, body: unknown) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  } as Response;
}

describe("OpenAI-compatible adapters (NVIDIA NIM / Groq)", () => {
  it("parses success, trims text, and sends system + user messages", async () => {
    const stub = stubFetch(() =>
      jsonResponse(200, {
        choices: [{ message: { content: "  hello from nim  " }, finish_reason: "stop" }],
        usage: { prompt_tokens: 3, completion_tokens: 4, total_tokens: 7 },
      })
    );
    try {
      const adapter = new NVIDIANIMAdapter({ apiKey: "k", model: "m1", baseUrl: "https://nim.test/v1" });
      const result = await adapter.generate({ message: "hi", systemPrompt: "sys", history: [{ role: "user", content: "prev" }] });
      assert.strictEqual(result.text, "hello from nim");
      assert.strictEqual(result.provider, "nvidia-nim");
      const body = JSON.parse(String(stub.calls[0].init?.body)) as { messages: Array<{ role: string; content: string }> };
      assert.strictEqual(body.messages[0].role, "system");
      assert.strictEqual(body.messages[1].content, "prev");
      assert.strictEqual(body.messages[2].content, "hi");
    } finally {
      stub.restore();
    }
  });

  it("classifies 429/5xx as transient and 401 as permanent", async () => {
    const adapter = new GroqAdapter({ apiKey: "k", model: "m1", baseUrl: "https://groq.test/v1" });
    for (const [status, transient] of [[429, true], [503, true], [401, false], [400, false]] as const) {
      const stub = stubFetch(() => jsonResponse(status, {}));
      try {
        await assert.rejects(adapter.generate({ message: "hi", systemPrompt: "s" }), (err: unknown) => {
          assert.ok(err instanceof ProviderError);
          assert.strictEqual((err as ProviderError).statusCode, status);
          assert.strictEqual((err as ProviderError).transient, transient);
          return true;
        });
      } finally {
        stub.restore();
      }
    }
  });

  it("rejects malformed and empty model output as validation errors", async () => {
    const adapter = new NVIDIANIMAdapter({ apiKey: "k", model: "m1", baseUrl: "https://nim.test/v1" });
    const badJson = stubFetch(() => ({
      ok: true,
      status: 200,
      json: async () => {
        throw new Error("not json");
      },
    }) as unknown as Response);
    try {
      await assert.rejects(adapter.generate({ message: "hi", systemPrompt: "s" }), (err: unknown) => {
        assert.strictEqual((err as ProviderError).code, "malformed_response");
        return true;
      });
    } finally {
      badJson.restore();
    }
    const empty = stubFetch(() => jsonResponse(200, { choices: [{ message: { content: "" } }] }));
    try {
      await assert.rejects(adapter.generate({ message: "hi", systemPrompt: "s" }), (err: unknown) => {
        assert.strictEqual((err as ProviderError).code, "empty_response");
        return true;
      });
    } finally {
      empty.restore();
    }
  });

  it("health check uses cheap GET /models, not generation", async () => {
    const stub = stubFetch(() => jsonResponse(200, { data: [] }));
    try {
      const adapter = new GroqAdapter({ apiKey: "k", model: "m1", baseUrl: "https://groq.test/v1" });
      const health = await adapter.healthCheck();
      assert.strictEqual(health.healthy, true);
      assert.ok(stub.calls[0].url.endsWith("/models"), `expected /models URL, got ${stub.calls[0].url}`);
      assert.notStrictEqual(stub.calls[0].init?.method, "POST");
    } finally {
      stub.restore();
    }
  });

  it("is not configured without API key or model (no invented defaults)", async () => {
    const groq = new GroqAdapter({ apiKey: "", model: "" });
    assert.strictEqual(groq.isConfigured(), false);
    await assert.rejects(groq.generate({ message: "hi", systemPrompt: "s" }), (err: unknown) => {
      assert.strictEqual((err as ProviderError).code, "not_configured");
      return true;
    });
    const nimNoModel = new NVIDIANIMAdapter({ apiKey: "k", model: "" });
    assert.strictEqual(nimNoModel.isConfigured(), false);
  });
});

describe("GeminiAdapter", () => {
  it("is not configured without a model ID", async () => {
    const adapter = new GeminiAdapter({ apiKey: "k", model: "" });
    assert.strictEqual(adapter.isConfigured(), false);
    await assert.rejects(adapter.generate({ message: "hi", systemPrompt: "s" }), (err: unknown) => {
      assert.strictEqual((err as ProviderError).code, "not_configured");
      return true;
    });
  });

  it("health check uses the models list endpoint, not generation", async () => {
    const stub = stubFetch(() => jsonResponse(200, { models: [] }));
    try {
      const adapter = new GeminiAdapter({ apiKey: "test-key", model: "some-model" });
      const health = await adapter.healthCheck();
      assert.strictEqual(health.healthy, true);
      assert.ok(stub.calls[0].url.includes("/v1beta/models"), `unexpected URL ${stub.calls[0].url}`);
    } finally {
      stub.restore();
    }
  });
});
