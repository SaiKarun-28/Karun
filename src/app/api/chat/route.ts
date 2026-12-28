import { NextRequest, NextResponse } from "next/server";
import { FailoverRouter } from "@/server/providers/router";
import { GeminiAdapter } from "@/server/providers/gemini";
import { NVIDIANIMAdapter } from "@/server/providers/nvidia-nim";
import { GroqAdapter } from "@/server/providers/groq";
import { ProviderError, ChatHistoryTurn, LLMRequest } from "@/server/providers/contract";
import { retrieveChunks, buildSystemPrompt, ScoredChunk } from "@/server/retrieval/index";
import { chatRateLimiter, rateLimit, RateLimitResult } from "@/server/ratelimit";
import { portfolioAnswer } from "@/server/chat/portfolio-answer";

export { rateLimit };

export const runtime = "nodejs";

export const MAX_MESSAGE_LENGTH = 1000;
export const MAX_BODY_BYTES = 16384;
export const MAX_HISTORY_TURNS = 10;

export const UNKNOWN_ANSWER =
  "I don't have verified information about that in Karun's portfolio. Try asking about his projects, skills, certificates, education, or contact details.";
export const UNAVAILABLE_ANSWER =
  "I'm temporarily unavailable right now. Please try again in a little while, or reach Karun directly via the contact section.";

export const router = new FailoverRouter({
  gemini: new GeminiAdapter(),
  "nvidia-nim": new NVIDIANIMAdapter(),
  groq: new GroqAdapter(),
});

interface ChatRouter {
  generate(request: LLMRequest): Promise<{
    text: string;
    provider?: string;
    model?: string;
    router?: { provider: string; attempts: number };
  }>;
}

interface ChatRateLimiter {
  check(key: string): Promise<RateLimitResult>;
}

export interface ChatHandlerDeps {
  router?: ChatRouter;
  limiter?: ChatRateLimiter;
  retrieve?: (query: string) => {
    chunks: ScoredChunk[];
    hasUnconfirmed: boolean;
    hasConflicts: boolean;
    hasNotVerified: boolean;
    hasStale: boolean;
  };
}

type ParseResult =
  | { ok: true; message: string; history: ChatHistoryTurn[] }
  | { ok: false; status: number; error: string };

export function parseChatBody(rawText: string): ParseResult {
  let body: unknown;
  try {
    body = JSON.parse(rawText);
  } catch {
    return { ok: false, status: 400, error: "Invalid JSON body" };
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, status: 400, error: "Request body must be a JSON object" };
  }
  const record = body as Record<string, unknown>;
  const message = record.message;
  if (typeof message !== "string" || !message.trim()) {
    return { ok: false, status: 400, error: "Message is required" };
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    return {
      ok: false,
      status: 400,
      error: `Message exceeds maximum length of ${MAX_MESSAGE_LENGTH} characters`,
    };
  }

  let history: ChatHistoryTurn[] = [];
  if (record.history !== undefined) {
    if (!Array.isArray(record.history)) {
      return { ok: false, status: 400, error: "History must be an array" };
    }
    const turns: ChatHistoryTurn[] = [];
    for (const entry of record.history) {
      if (!entry || typeof entry !== "object") continue;
      const turn = entry as Record<string, unknown>;
      if (turn.role !== "user" && turn.role !== "assistant") continue;
      if (typeof turn.content !== "string" || !turn.content.trim()) continue;
      turns.push({
        role: turn.role,
        content: turn.content.slice(0, MAX_MESSAGE_LENGTH),
      });
    }
    history = turns.slice(-MAX_HISTORY_TURNS);
  }

  return { ok: true, message: message.trim(), history };
}

export function getClientIp(req: NextRequest): string {
  const realIp = req.headers.get("x-real-ip");
  if (realIp) return realIp;
  const forwardedFor = req.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const first = forwardedFor.split(",")[0]?.trim();
    if (first) return first;
  }
  return "unknown";
}

function errorResponse(status: number, error: string, extra?: Record<string, unknown>) {
  return NextResponse.json(
    { error, requestId: crypto.randomUUID(), ...extra },
    { status }
  );
}

export async function handleChatRequest(
  req: NextRequest,
  deps: ChatHandlerDeps = {}
): Promise<NextResponse> {
  const activeRouter = deps.router ?? router;
  const limiter = deps.limiter ?? chatRateLimiter;
  const doRetrieve =
    deps.retrieve ??
    ((query: string) => retrieveChunks(query, { limit: 5, excludeUnconfirmed: false }));

  const ip = getClientIp(req);
  const limit = await limiter.check(ip);
  if (!limit.allowed) {
    const res = errorResponse(429, "Too many requests. Please wait a moment and try again.", {
      retryAfter: limit.retryAfter,
    });
    if (limit.retryAfter) res.headers.set("Retry-After", String(limit.retryAfter));
    return res;
  }

  const contentLength = Number(req.headers.get("content-length") ?? "");
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return errorResponse(413, "Request body too large");
  }

  let rawText: string;
  try {
    rawText = await req.text();
  } catch {
    return errorResponse(400, "Invalid request body");
  }
  if (new TextEncoder().encode(rawText).length > MAX_BODY_BYTES) {
    return errorResponse(413, "Request body too large");
  }

  const parsed = parseChatBody(rawText);
  if (!parsed.ok) {
    return errorResponse(parsed.status, parsed.error);
  }

  const greetingRegex = /^\s*(hi|hello|hey|greetings|good\s+(morning|afternoon|evening))\b/i;
  if (greetingRegex.test(parsed.message)) {
    return NextResponse.json({
      answer: "Hello! I am Karun's AI Portfolio Assistant. How can I help you explore Karun's projects, technical skills, certificates, or background today?",
      sources: [{ title: "Portfolio", url: "/#about" }],
      provider: null,
      requestId: crypto.randomUUID(),
    });
  }

  const { chunks, hasUnconfirmed, hasConflicts, hasNotVerified, hasStale } = doRetrieve(parsed.message);

  if (chunks.length === 0) {
    return NextResponse.json({
      answer: UNKNOWN_ANSWER,
      sources: [],
      provider: null,
      requestId: crypto.randomUUID(),
    });
  }

  const systemPrompt = buildSystemPrompt(chunks, {
    hasUnconfirmed,
    hasConflicts,
    hasNotVerified,
    hasStale,
  });

  const seenUrls = new Set<string>();
  const sources: Array<{ title: string; url: string }> = [];
  for (const chunk of chunks) {
    for (const url of chunk.source_urls ?? []) {
      if (!url || seenUrls.has(url)) continue;
      if (!/^https?:\/\//i.test(url) && !url.startsWith("/")) continue;
      seenUrls.add(url);
      sources.push({ title: chunk.entity || chunk.sourceTitle, url });
    }
  }

  try {
    const response = await activeRouter.generate({
      message: parsed.message,
      systemPrompt,
      history: parsed.history,
      temperature: 0.3,
      maxTokens: 512,
    });
    return NextResponse.json({
      answer: response.text,
      sources,
      provider: response.provider ?? null,
      model: response.model ?? null,
      requestId: crypto.randomUUID(),
    });
  } catch (err: unknown) {
    if (err instanceof ProviderError) {
      console.error(`[chat] provider failure code=${err.code}`);
      const fallback = portfolioAnswer(parsed.message, chunks);
      return NextResponse.json({
        answer: fallback?.answer ?? UNAVAILABLE_ANSWER,
        sources: fallback?.sources ?? [],
        provider: null,
        mode: fallback ? "portfolio" : "unavailable",
        requestId: crypto.randomUUID(),
      });
    }
    console.error("[chat] error code=internal_error");
    return errorResponse(500, "Unable to process your request right now.");
  }
}

export async function POST(req: NextRequest) {
  return handleChatRequest(req);
}
