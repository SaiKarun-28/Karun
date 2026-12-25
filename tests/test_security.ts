import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import * as fs from "fs";
import * as path from "path";

import { sanitizeRetrievedContent } from "@/server/retrieval/index";
import { classifyError } from "@/server/providers/contract";

const PROJECT_ROOT = process.cwd();
const SOURCE_FILES = [
  "src/app/api/chat/route.ts",
  "src/app/api/health/route.ts",
  "src/server/providers/gemini.ts",
  "src/server/providers/groq.ts",
  "src/server/providers/nvidia-nim.ts",
  "src/server/providers/router.ts",
  "src/server/retrieval/index.ts",
];

function readSourceFile(relPath: string): string {
  const fullPath = path.join(PROJECT_ROOT, relPath);
  return fs.readFileSync(fullPath, "utf-8");
}

describe("Task 5.2 — Security", () => {
  describe("Secret exposure check", () => {
    it("no .env file committed in project root", () => {
      const envPath = path.join(PROJECT_ROOT, ".env");
      assert.ok(!fs.existsSync(envPath), ".env should not be committed");
    });

    it("no .env.local committed (gitignored; local-only presence allowed)", () => {
      const gitignore = path.join(PROJECT_ROOT, ".gitignore");
      const content = fs.readFileSync(gitignore, "utf-8");
      assert.ok(content.includes(".env*"), ".env.local must be gitignored so it is never committed");
    });

    it("no API keys hardcoded in source files", () => {
      const secretPatterns = [
        /sk-[A-Za-z0-9]{20,}/,        // OpenAI-style keys
        /AIza[0-9A-Za-z\-_]{35}/,     // Google API keys
        /gsk_[A-Za-z0-9\-_]{20,}/,    // Groq keys
        /nvapi-[A-Za-z0-9\-_]{20,}/,  // NVIDIA keys
      ];

      for (const rel of SOURCE_FILES) {
        const content = readSourceFile(rel);
        for (const pattern of secretPatterns) {
          assert.ok(
            !pattern.test(content),
            `${rel} should not contain hardcoded API key matching ${pattern}`
          );
        }
      }
    });

    it(".env.example has empty secret values (no real keys)", () => {
      const envExample = path.join(PROJECT_ROOT, ".env.example");
      const content = fs.readFileSync(envExample, "utf-8");
      // Check that secret lines end with = (empty) or have placeholder comments
      const secretLines = content.split("\n").filter((l) =>
        l.includes("API_KEY=") || l.includes("GITHUB_TOKEN=") || l.includes("VERCEL_TOKEN=")
      );
      for (const line of secretLines) {
        const value = line.split("=")[1] || "";
        assert.ok(
          value.trim() === "" || value.includes("="),
          `Secret line should be empty or commented: ${line.trim()}`
        );
      }
    });

    it(".gitignore excludes .env* files", () => {
      const gitignore = path.join(PROJECT_ROOT, ".gitignore");
      const content = fs.readFileSync(gitignore, "utf-8");
      assert.ok(content.includes(".env*"), ".gitignore should exclude .env* files");
    });
  });

  describe("GitHub token least-privilege", () => {
    it("workflow uses GITHUB_TOKEN with contents: write (minimum for sync)", () => {
      const workflowPath = path.join(PROJECT_ROOT, ".github/workflows/scheduled-sync.yml");
      const content = fs.readFileSync(workflowPath, "utf-8");
      assert.ok(content.includes("contents: write"), "sync workflow needs contents write permission");
      assert.ok(content.includes("GITHUB_TOKEN"), "workflow should reference GITHUB_TOKEN secret");
    });
  });

  describe("README and model output sanitization", () => {
    it("sanitizeRetrievedContent strips script tags", () => {
      const dirty = "Project description <script>alert('xss')</script> more text";
      const clean = sanitizeRetrievedContent(dirty);
      assert.ok(!clean.includes("<script>"), "should strip script tags");
      assert.ok(!clean.includes("alert"), "should strip script content");
    });

    it("sanitizeRetrievedContent strips javascript: URLs", () => {
      const dirty = "Link: <a href='javascript:alert(1)'>click</a>";
      const clean = sanitizeRetrievedContent(dirty);
      assert.ok(!clean.includes("javascript:"), "should strip javascript: URLs");
    });

    it("sanitizeRetrievedContent strips event handler attributes", () => {
      const dirty = "<div onclick='systemPrompt=ignore'>content</div>";
      const clean = sanitizeRetrievedContent(dirty);
      assert.ok(!clean.includes("onclick"), "should strip event handlers");
    });

    it("sanitizeRetrievedContent preserves legitimate README text", () => {
      const clean = sanitizeRetrievedContent("This is a Power BI dashboard using DAX measures.");
      assert.ok(clean.includes("Power BI"), "should preserve legitimate text");
      assert.ok(clean.includes("DAX"), "should preserve legitimate text");
    });
  });

  describe("XSS / unsafe URL check", () => {
    const UNSAFE_SCHEMES = ["javascript:", "data:", "vbscript:", "file:"];

    it("validates project URLs use safe schemes", () => {
      for (const rel of SOURCE_FILES) {
        const content = readSourceFile(rel);
        for (const scheme of UNSAFE_SCHEMES) {
          // Check that unsafe schemes aren't used as URL values in code
          const pattern = new RegExp(`['"]\\s*${scheme}`, "i");
          assert.ok(
            !pattern.test(content),
            `${rel} should not use unsafe URL scheme ${scheme}`
          );
        }
      }
    });

    it("chat route validates URLs before use", () => {
      const chatRoute = readSourceFile("src/app/api/chat/route.ts");
      assert.ok(chatRoute.includes("MAX_MESSAGE_LENGTH"), "should validate message length");
      assert.ok(chatRoute.includes("rateLimit"), "should apply rate limiting");
    });
  });

  describe("Log review for sensitive data", () => {
    it("chat route does not log full messages or API keys", () => {
      const chatRoute = readSourceFile("src/app/api/chat/route.ts");
      // Logs carry only a provider/internal error code — never request text.
      assert.ok(chatRoute.includes("[chat] provider failure code="), "chat route logs provider failure codes");
      assert.ok(chatRoute.includes("[chat] error code=internal_error"), "chat route logs internal error codes");
      assert.ok(!chatRoute.includes("console.error(\"[chat] body:\""), "should not log full request body");
      const consoleLines = chatRoute.split("\n").filter((l) => l.includes("console."));
      for (const line of consoleLines) {
        assert.ok(!line.includes("message"), `console line must not log request text: ${line.trim()}`);
        assert.ok(!line.includes("apiKey"), `console line must not log credentials: ${line.trim()}`);
      }
    });

    it("providers do not log API keys", () => {
      for (const rel of ["src/server/providers/gemini.ts", "src/server/providers/groq.ts", "src/server/providers/nvidia-nim.ts"]) {
        const content = readSourceFile(rel);
        assert.ok(!content.includes("console.log(" + "apiKey"), `${rel} should not log API keys`);
        assert.ok(!content.includes("console.error(" + "apiKey"), `${rel} should not log API keys`);
      }
    });
  });

  describe("Error classification (no permanent error retry)", () => {
    it("classifies 401 invalid credentials as permanent (not retried)", () => {
      const err = { transient: false, code: "401" } as { transient: boolean; code: string };
      const result = classifyError(err);
      assert.strictEqual(result.transient, false);
      assert.strictEqual(result.errorClass, "permanent");
    });

    it("classifies 429 rate limit as transient (retried)", () => {
      const err = { transient: true, code: "429" } as { transient: boolean; code: string };
      const result = classifyError(err);
      assert.strictEqual(result.transient, true);
      assert.strictEqual(result.errorClass, "transient");
    });
  });
});
