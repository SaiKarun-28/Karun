"use client";

import { m, AnimatePresence, useReducedMotion } from "motion/react";
import { useState, useCallback, useRef, useEffect } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import { Button } from "@/components/ui/button";

const assistantMarkdownComponents: Components = {
  p: ({ children }) => <p className="mb-2 leading-relaxed last:mb-0">{children}</p>,
  ul: ({ children }) => <ul className="mb-2 ml-4 list-disc last:mb-0">{children}</ul>,
  ol: ({ children }) => <ol className="mb-2 ml-4 list-decimal last:mb-0">{children}</ol>,
  li: ({ children }) => <li className="mb-1">{children}</li>,
  strong: ({ children }) => <strong className="font-semibold text-foreground">{children}</strong>,
  code: ({ children }) => (
    <code className="rounded bg-[#161A24] px-1 font-mono text-xs text-foreground">{children}</code>
  ),
  h3: ({ children }) => <h3 className="mb-1 mt-2 font-semibold text-foreground first:mt-0">{children}</h3>,
  a: ({ href, children }) => {
    const external = href?.startsWith("http");
    return (
      <a
        href={href}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        className="text-primary underline underline-offset-4 hover:text-accent"
      >
        {children}
      </a>
    );
  },
};

function stripSourceLines(content: string): string {
  return content
    .split("\n")
    .filter((line) => !/^\s*(sources?|source links?)\s*:\s*.+https?:\/\//i.test(line))
    .join("\n")
    .trimEnd();
}

const SUGGESTED_QUESTIONS = [
  "What projects has Karun built?",
  "Tell me about the AI Research Agent",
  "What is Karun's technical focus?",
  "How can I contact Karun?",
];

const MAX_HISTORY_TURNS = 6;

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Array<{ title: string; url: string }>;
}

interface SourceLink {
  title: string;
  url: string;
}

const springPanel = { type: "spring" as const, stiffness: 300, damping: 25, mass: 0.8 };
const springQuick = { type: "spring" as const, stiffness: 400, damping: 30, mass: 0.7 };
const springCard = { type: "spring" as const, stiffness: 300, damping: 25, mass: 0.8 };

export function Chatbot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const closeChat = useCallback(() => {
    setOpen(false);
    toggleRef.current?.focus();
  }, []);

  const openChat = useCallback(() => {
    setOpen(true);
    setTimeout(() => inputRef.current?.focus(), 100);
  }, []);

  useEffect(() => {
    const handler = () => openChat();
    window.addEventListener("karun:open-chat", handler);
    return () => window.removeEventListener("karun:open-chat", handler);
  }, [openChat]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeChat();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, closeChat]);

  const addMessage = useCallback((message: Message) => {
    setMessages((prev) => [...prev, message]);
  }, []);

  const handleSend = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const text = input.trim();
      if (!text || loading) return;

      const history = messages
        .slice(-MAX_HISTORY_TURNS)
        .map((m) => ({ role: m.role, content: m.content.slice(0, 1000) }));

      const userMessage: Message = {
        id: crypto.randomUUID(),
        role: "user",
        content: text,
      };
      addMessage(userMessage);
      setInput("");
      setLoading(true);
      setError(null);

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: text, history }),
        });

        if (!res.ok) {
          throw new Error("Failed to get response");
        }

        const data = await res.json();
        const assistantMessage: Message = {
          id: crypto.randomUUID(),
          role: "assistant",
          content: data.answer || "I couldn't find verified information about that.",
          sources: data.sources,
        };
        addMessage(assistantMessage);
      } catch {
        setError("I'm having trouble connecting. Please try again later.");
      } finally {
        setLoading(false);
      }
    },
    [input, loading, messages, addMessage]
  );

  const handleSuggestion = useCallback((q: string) => {
    setInput(q);
    inputRef.current?.focus();
  }, []);

  const toggleLabel = open ? "Close assistant" : "Open Karun's AI Portfolio Assistant";

  return (
    <>
      <m.button
        ref={toggleRef}
        onClick={open ? closeChat : openChat}
        aria-label={toggleLabel}
        aria-expanded={open}
        aria-controls="chat-panel"
        className={`fixed bottom-5 right-5 sm:bottom-7 sm:right-7 z-[60] flex h-12 w-12 items-center justify-center rounded-full border border-border bg-primary text-primary-foreground shadow-[0_10px_35px_rgba(20,184,166,0.35)] transition-all ${open ? "scale-95" : "scale-100"} ${!open && !prefersReducedMotion ? "bot-wave-active bot-float" : ""} hover-glow-teal focus-visible-ring`}
        whileHover={prefersReducedMotion ? undefined : { scale: 1.07, transition: springQuick }}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.95, transition: springQuick }}
      >
        <svg
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          {/* Antenna */}
          <line x1="12" y1="3" x2="12" y2="6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="12" cy="2.6" r="1.2" fill="currentColor" />
          {/* Head */}
          <rect x="6" y="6" width="12" height="10" rx="3.5" fill="currentColor" />
          {/* Eyes */}
          <circle className="bot-eye" cx="9.8" cy="11" r="1.15" fill="var(--primary)" />
          <circle className="bot-eye" cx="14.2" cy="11" r="1.15" fill="var(--primary)" />
          {/* Left arm */}
          <line x1="6" y1="13.5" x2="4" y2="15.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          {/* Right waving arm */}
          <g className="bot-arm">
            <line x1="18" y1="14" x2="21.2" y2="10.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <circle cx="21.4" cy="10.1" r="1.1" fill="currentColor" />
          </g>
          {/* Body */}
          <path d="M8.5 17.5h7a2 2 0 0 1 2 2v1H6.5v-1a2 2 0 0 1 2-2z" fill="currentColor" />
        </svg>
        <span className="sr-only">{toggleLabel}</span>
      </m.button>

      <AnimatePresence>
        {open && (
          <m.div
            key="chat-panel"
            id="chat-panel"
            role="dialog"
            aria-modal="false"
            aria-label="Karun's AI Portfolio Assistant"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 16 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 16 }}
            transition={springPanel}
            style={{ transformOrigin: "bottom right" }}
            className="fixed inset-x-3 bottom-[5.25rem] z-[60] flex h-[min(34rem,calc(100dvh-7rem))] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl sm:inset-x-auto sm:bottom-24 sm:right-7 sm:w-[420px] glow-teal"
          >
            <div className="flex items-center justify-between border-b border-border px-4 py-3.5">
              <div><p className="section-kicker">Portfolio assistant</p><h3 className="mt-0.5 text-sm font-semibold text-foreground">Ask me anything</h3></div>
              <m.button
                onClick={closeChat}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center p-1 text-muted-foreground hover:text-foreground rounded hover:bg-[#131720]"
                aria-label="Close assistant"
                whileHover={prefersReducedMotion ? undefined : { scale: 1.05, transition: springQuick }}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.95, transition: springQuick }}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </m.button>
            </div>

            <div
              className="flex-1 overflow-y-auto p-4 space-y-4"
              ref={scrollRef}
              role="log"
              aria-live="polite"
              aria-label="Conversation"
            >
              {messages.length === 0 && (
                <m.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={springCard}
                  className="flex flex-col items-center justify-center h-full text-center"
                >
                  <p className="text-muted-foreground text-sm mb-6">
                    Ask me about Karun&apos;s verified portfolio.
                  </p>
                  <div className="flex flex-col gap-2 w-full">
                    {SUGGESTED_QUESTIONS.map((q, i) => (
                      <m.button
                        key={q}
                        onClick={() => handleSuggestion(q)}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ ...springCard, delay: i * 0.05 }}
                        whileHover={prefersReducedMotion ? undefined : { x: 4, transition: springQuick }}
                        whileTap={prefersReducedMotion ? undefined : { scale: 0.98, transition: springQuick }}
                        className="text-left px-4 py-2 min-h-[44px] rounded-lg border border-border/60 bg-[#0A0C12]/60 text-sm text-foreground transition-colors hover:border-primary/50 hover:text-primary hover:bg-[#101218]/80"
                      >
                        {q}
                      </m.button>
                    ))}
                  </div>
                </m.div>
              )}

              <AnimatePresence mode="popLayout">
                {messages.map((msg) => (
                  <m.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10, height: 0 }}
                    transition={springCard}
                    className={`flex flex-col gap-2 max-w-[85%] ${
                      msg.role === "user" ? "ml-auto text-right" : "mr-auto"
                    }`}
                  >
                    <m.div
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={springCard}
                      className={`inline-block max-w-full break-words rounded-2xl px-4 py-2.5 text-sm [overflow-wrap:anywhere] ${
                        msg.role === "user"
                          ? "bg-primary text-primary-foreground"
                          : "border border-border bg-[#101218] text-foreground"
                      }`}
                    >
                      {msg.role === "assistant" ? (
                        <div className="text-left">
                          <ReactMarkdown components={assistantMarkdownComponents}>
                            {stripSourceLines(msg.content)}
                          </ReactMarkdown>
                        </div>
                      ) : (
                        msg.content
                      )}
                    </m.div>
                    {msg.sources && msg.sources.length > 0 && msg.role === "assistant" && (
                      <m.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ ...springCard, delay: 0.1 }}
                        className="flex flex-wrap gap-2"
                      >
                        {(msg.sources as SourceLink[]).map((s) => (
                          <a
                            key={s.url}
                            href={s.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-mono text-primary underline underline-offset-4 hover:text-accent"
                          >
                            {s.title}
                          </a>
                        ))}
                      </m.div>
                    )}
                  </m.div>
                ))}
              </AnimatePresence>

              {error && (
                <m.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={springCard}
                  role="alert"
                  className="rounded-lg bg-destructive/10 border border-destructive/20 p-3 text-xs text-destructive"
                >
                  {error}
                </m.div>
              )}

              {loading && (
                <m.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={springCard}
                  className="flex gap-2 items-center"
                  role="status"
                  aria-live="polite"
                >
                  <div className="flex h-6 w-6 flex-col justify-center items-center gap-1.5 rounded-full border border-border bg-[#161A24] p-1" aria-hidden="true">
                    {[0, 1, 2].map((i) => (
                      <m.div
                        key={i}
                        className="h-1 w-1 rounded-full bg-primary"
                        animate={
                          prefersReducedMotion
                            ? undefined
                            : { scale: [1, 0.5, 1], opacity: [1, 0.4, 1] }
                        }
                        transition={{
                          duration: 0.6,
                          repeat: Infinity,
                          delay: i * 0.1,
                          ease: "easeInOut",
                        }}
                      />
                    ))}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    <span className="sr-only">Assistant is </span>Thinking&hellip;
                  </span>
                </m.div>
              )}
            </div>

            <form
              onSubmit={handleSend}
              className="border-t border-border bg-[#0A0C12]/60 p-3"
            >
              <div className="flex gap-2">
                <label htmlFor="chat-assistant-input" className="sr-only">
                  Ask about Karun&apos;s portfolio
                </label>
                <input
                  id="chat-assistant-input"
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about the portfolio…"
                  autoComplete="off"
                  className="min-w-0 flex-1 rounded-lg border border-border bg-[#101218] px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/70 focus-visible-ring disabled:opacity-50"
                  disabled={loading}
                />
                <Button
                  type="submit"
                  disabled={loading || !input.trim()}
                  variant="primary"
                  className="px-4 min-h-[44px] min-w-[44px]"
                  aria-label="Send message"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <line x1="22" y1="2" x2="11" y2="13" />
                    <polygon points="22 2 15 22 11 13 2 9 22 2" />
                  </svg>
                </Button>
              </div>
              {loading && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Responses are generated from verified portfolio knowledge only.
                </p>
              )}
            </form>
          </m.div>
        )}
      </AnimatePresence>
    </>
  );
}
