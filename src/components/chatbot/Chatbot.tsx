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
    <code className="rounded bg-secondary px-1 font-mono text-xs text-foreground">{children}</code>
  ),
  h3: ({ children }) => <h3 className="mb-1 mt-2 font-heading text-sm font-bold text-foreground first:mt-0">{children}</h3>,
  a: ({ href, children }) => {
    const external = href?.startsWith("http");
    return (
      <a
        href={href}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        className="font-medium text-[#C83C12] underline underline-offset-4 hover:text-[#171717]"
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

const springPanel = { type: "spring" as const, stiffness: 300, damping: 26, mass: 0.8 };
const springQuick = { type: "spring" as const, stiffness: 400, damping: 30, mass: 0.7 };
const springCard = { type: "spring" as const, stiffness: 300, damping: 26, mass: 0.8 };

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

  const toggleLabel = open ? "Close assistant" : "Open Karun's AI Portfolio Assistant";

  return (
    <>
      <m.button
        ref={toggleRef}
        onClick={open ? closeChat : openChat}
        aria-label={toggleLabel}
        aria-expanded={open}
        aria-controls="chat-panel"
        className={`fixed right-5 bottom-5 z-[60] flex h-13 w-13 items-center justify-center rounded-full border border-[#171717]/15 bg-[#171717] text-[#FAF6F0] shadow-[0_10px_24px_rgba(23,23,23,0.22)] transition-colors hover:bg-[#F4511E] hover:border-[#F4511E] sm:right-7 sm:bottom-7 ${open ? "scale-95 bg-[#F4511E] border-[#F4511E]" : "scale-100"} ${!open && !prefersReducedMotion ? "bot-wave-active bot-float" : ""} focus-visible-ring`}
        whileHover={prefersReducedMotion ? undefined : { scale: 1.05, transition: springQuick }}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.96, transition: springQuick }}
      >
        <svg
          width="26"
          height="26"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          {/* Antenna */}
          <line x1="12" y1="3" x2="12" y2="6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="12" cy="2.6" r="1.2" fill="#F4511E" />
          {/* Head */}
          <rect x="6" y="6" width="12" height="10" rx="3.5" fill="currentColor" />
          {/* Eyes */}
          <circle className="bot-eye" cx="9.8" cy="11" r="1.15" fill="#171717" />
          <circle className="bot-eye" cx="14.2" cy="11" r="1.15" fill="#171717" />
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
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 14 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 14 }}
            transition={springPanel}
            style={{ transformOrigin: "bottom right" }}
            className="fixed inset-x-3 bottom-[5.25rem] z-[60] flex h-[min(34rem,calc(100dvh-7rem))] flex-col overflow-hidden rounded-lg border border-foreground/20 bg-card shadow-[0_20px_50px_rgba(23,23,23,0.18)] sm:inset-x-auto sm:right-7 sm:bottom-24 sm:w-[420px]"
          >
            <div className="flex items-center justify-between border-b border-border bg-secondary/70 px-4 py-3.5">
              <div>
                <p className="section-kicker text-[#C83C12]">Portfolio assistant</p>
                <h3 className="mt-0.5 font-heading text-base font-bold text-foreground">
                  Ask me anything
                </h3>
              </div>
              <m.button
                onClick={closeChat}
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-md border border-transparent text-muted-foreground transition-colors hover:border-border hover:bg-card hover:text-foreground focus-visible-ring"
                aria-label="Close assistant"
                whileHover={prefersReducedMotion ? undefined : { scale: 1.04, transition: springQuick }}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.96, transition: springQuick }}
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
              className="flex-1 space-y-4 overflow-y-auto p-4"
              ref={scrollRef}
              role="log"
              aria-live="polite"
              aria-label="Conversation"
            >
              {messages.length === 0 && (
                <m.div
                  initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
                  animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                  transition={springCard}
                  className="flex h-full flex-col items-center justify-center px-4 text-center"
                >
                  <div className="max-w-[290px] space-y-2.5 rounded-lg border border-border bg-secondary/55 px-6 py-7">
                    <p className="font-heading text-xl font-bold text-foreground">
                      Welcome<span className="text-[#F4511E]">.</span>
                    </p>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      Ask me anything about Karun&apos;s projects, skills,
                      experience, or contact details.
                    </p>
                  </div>
                </m.div>
              )}

              <AnimatePresence mode="popLayout">
                {messages.map((msg) => (
                  <m.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8, height: 0 }}
                    transition={springCard}
                    className={`flex max-w-[86%] flex-col gap-2 ${
                      msg.role === "user" ? "ml-auto text-right" : "mr-auto"
                    }`}
                  >
                    <m.div
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={springCard}
                      className={`inline-block max-w-full break-words rounded-lg px-4 py-2.5 text-sm [overflow-wrap:anywhere] ${
                        msg.role === "user"
                          ? "bg-[#171717] text-[#FAF6F0]"
                          : "border border-border bg-secondary/65 text-foreground"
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
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ ...springCard, delay: 0.08 }}
                        className="flex flex-wrap gap-2"
                      >
                        {(msg.sources as SourceLink[]).map((s) => (
                          <a
                            key={s.url}
                            href={s.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-mono text-xs text-[#C83C12] underline underline-offset-4 hover:text-foreground"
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
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={springCard}
                  role="alert"
                  className="rounded-md border border-destructive/25 bg-destructive/10 p-3 text-xs text-destructive"
                >
                  {error}
                </m.div>
              )}

              {loading && (
                <m.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={springCard}
                  className="flex items-center gap-2"
                  role="status"
                  aria-live="polite"
                >
                  <div
                    className="flex h-6 w-6 flex-col items-center justify-center gap-1 rounded-full border border-border bg-secondary p-1"
                    aria-hidden="true"
                  >
                    {[0, 1, 2].map((i) => (
                      <m.div
                        key={i}
                        className="h-1 w-1 rounded-full bg-[#F4511E]"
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
              className="border-t border-border bg-secondary/55 p-3"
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
                  className="min-w-0 flex-1 rounded-full border border-border bg-card px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/80 focus-visible-ring disabled:opacity-50"
                  disabled={loading}
                />
                <Button
                  type="submit"
                  disabled={loading || !input.trim()}
                  variant="primary"
                  className="min-h-[44px] min-w-[44px] px-4"
                  aria-label="Send message"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="17"
                    height="17"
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
