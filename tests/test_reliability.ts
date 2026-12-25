import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import * as crypto from "crypto";
import * as fs from "fs";
import * as path from "path";

import { FailoverRouter } from "@/server/providers/router";
import { LLMProvider, ProviderError } from "@/server/providers/contract";
import {
  retrieve,
  retrieveWithCaveats,
  buildSystemPrompt,
  getKnowledgeBaseStats,
} from "@/server/retrieval/index";

function makeFailingAdapter(name: string, fail: boolean, transient: boolean) {
  return {
    generate: async () => {
      if (fail) throw new ProviderError(name, "test", "failure", transient);
      return { text: `ok from ${name}`, provider: name, model: "m", durationMs: 1 };
    },
    healthCheck: async () => ({ provider: name, healthy: !fail }),
    isConfigured: () => true,
  };
}

const FAST = { maxRetries: 0, backoffMs: 0, timeoutMs: 1000, deadlineMs: 10000 };

describe("Task 5.4 — Reliability", () => {
  describe("Provider failure scenarios", () => {
    it("Gemini timeout (transient) → fails over to NVIDIA NIM", async () => {
      const router = new FailoverRouter({
        gemini: makeFailingAdapter("gemini", true, true),
        "nvidia-nim": makeFailingAdapter("nvidia-nim", false, false),
        groq: makeFailingAdapter("groq", false, false),
      }, FAST);
      const result = await router.generate({ message: "hi", systemPrompt: "sys" });
      assert.strictEqual(result.router.provider, "nvidia-nim");
    });

    it("Gemini + NIM both fail → fails over to Groq", async () => {
      const router = new FailoverRouter({
        gemini: makeFailingAdapter("gemini", true, true),
        "nvidia-nim": makeFailingAdapter("nvidia-nim", true, true),
        groq: makeFailingAdapter("groq", false, false),
      }, FAST);
      const result = await router.generate({ message: "hi", systemPrompt: "sys" });
      assert.strictEqual(result.router.provider, "groq");
    });

    it("All providers fail → graceful error, no crash", async () => {
      const router = new FailoverRouter({
        gemini: makeFailingAdapter("gemini", true, false),
        "nvidia-nim": makeFailingAdapter("nvidia-nim", true, false),
        groq: makeFailingAdapter("groq", true, false),
      }, FAST);
      let threw = false;
      try {
        await router.generate({ message: "hi", systemPrompt: "sys" });
      } catch (err) {
        threw = true;
        assert.ok(err instanceof ProviderError);
        assert.strictEqual((err as ProviderError).code, "all_providers_failed");
      }
      assert.ok(threw, "should throw all_providers_failed");
    });

    it("Permanent error (401) is not retried endlessly", async () => {
      let calls = 0;
      const permanentFailAdapter: LLMProvider = {
        generate: async () => {
          calls++;
          throw new ProviderError("gemini", "401", "invalid credentials", false);
        },
        healthCheck: async () => ({ provider: "gemini", healthy: false }),
        isConfigured: () => true,
      };
      const router = new FailoverRouter({
        gemini: permanentFailAdapter,
        "nvidia-nim": makeFailingAdapter("nvidia-nim", false, false),
      }, FAST);
      const result = await router.generate({ message: "hi", systemPrompt: "sys" });
      assert.strictEqual(result.router.provider, "nvidia-nim");
      assert.strictEqual(calls, 1, "permanent error should not retry");
    });
  });

  describe("Retrieval failure / empty knowledge", () => {
    it("returns empty array for queries with no matching evidence", () => {
      const results = retrieve("zzzqwq nonexistent topic xyz");
      assert.ok(Array.isArray(results));
      assert.strictEqual(results.length, 0);
    });

    it("buildSystemPrompt handles empty evidence gracefully", () => {
      const prompt = buildSystemPrompt([]);
      assert.ok(prompt.includes("No relevant evidence found"));
      assert.ok(prompt.includes("You are Karun's AI Portfolio Assistant"));
    });

    it("retrieveWithCaveats returns empty items with false flags for no match", () => {
      const result = retrieveWithCaveats("zzzqwq nonexistent");
      assert.ok(Array.isArray(result.items));
      assert.strictEqual(result.hasUnconfirmed, false);
      assert.strictEqual(result.hasConflicts, false);
    });
  });

  describe("Last successful content preservation", () => {
    const PROJECTS_FILE = path.join(process.cwd(), "src", "content", "projects.json");

    it("published projects file exists and parses (last-known-good content)", () => {
      assert.ok(fs.existsSync(PROJECTS_FILE), "published projects.json should exist");
      const data = JSON.parse(fs.readFileSync(PROJECTS_FILE, "utf-8")) as {
        projects: Array<{ id: string; url: string }>;
      };
      assert.ok(Array.isArray(data.projects));
      assert.ok(data.projects.length > 0);
      const ids = data.projects.map((p) => p.id);
      assert.strictEqual(new Set(ids).size, ids.length, "project ids should be unique");
    });

    it("published projects hash is stable across reads", () => {
      const hash = () =>
        crypto.createHash("sha256").update(fs.readFileSync(PROJECTS_FILE)).digest("hex");
      assert.strictEqual(hash(), hash());
    });
  });

  describe("Knowledge base stats (observability)", () => {
    it("getKnowledgeBaseStats returns complete stats", () => {
      const stats = getKnowledgeBaseStats();
      assert.ok(typeof stats.totalItems === "number");
      assert.ok(typeof stats.byTopic === "object");
      assert.ok(typeof stats.byVerification === "object");
      assert.ok(typeof stats.unconfirmedCount === "number");
      assert.ok(stats.totalItems > 0);
    });
  });

  describe("Circuit breaker cooldown", () => {
    it("provider enters cooldown after consecutive failures", async () => {
      const router = new FailoverRouter({
        gemini: makeFailingAdapter("gemini", true, false),
        "nvidia-nim": makeFailingAdapter("nvidia-nim", true, false),
        groq: makeFailingAdapter("groq", true, false),
      }, FAST);
      for (let i = 0; i < 3; i++) {
        try {
          await router.generate({ message: "hi", systemPrompt: "sys" });
        } catch {}
      }
      const groqState = router.getProviderState("groq");
      assert.ok(groqState, "groq state should be tracked");
      assert.strictEqual(groqState!.consecutiveFailures, 3);
      assert.strictEqual(groqState!.healthy, false);
      assert.ok(groqState!.cooldownUntil > Date.now(), "cooldown should be set");
    });
  });
});
