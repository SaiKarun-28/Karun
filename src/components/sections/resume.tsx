"use client";

import { m } from "motion/react";
import profileData from "@/content/profile.json";

interface ProfileData {
  resume?: { available?: boolean; filePath?: string | null };
}

const springCard = { type: "spring", stiffness: 280, damping: 28, mass: 1 } as const;

export function Resume() {
  const profile = profileData as unknown as ProfileData;
  const filePath = profile.resume?.filePath ?? null;
  const available = Boolean(profile.resume?.available && filePath);

  return (
    <section className="scroll-mt-24 border-t border-border bg-secondary/40 px-4 py-16 sm:px-6 sm:py-24">
      <div className="section-shell">
        <div className="section-accent mb-10">
          <span className="section-kicker shrink-0 text-[#C83C12]">07 / Curriculum Vitae</span>
          <h2 className="shrink-0 font-heading text-[clamp(1.9rem,3.4vw,2.6rem)] font-bold tracking-[-0.025em] text-foreground">
            Resume
          </h2>
          <span className="rule" aria-hidden="true" />
        </div>

        <m.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={springCard}
        >
          {available && filePath ? (
            <div className="relative overflow-hidden rounded-lg border border-border bg-card p-8 sm:p-12">
              <div
                className="pointer-events-none absolute top-0 left-0 h-full w-1.5 bg-[#F4511E]"
                aria-hidden="true"
              />
              <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="max-w-xl">
                  <p className="font-mono text-xs font-medium uppercase tracking-[0.08em] text-[#C83C12]">
                    PDF Document
                  </p>
                  <h3 className="mt-2 font-heading text-2xl font-bold text-foreground sm:text-3xl">
                    Karun&apos;s <em className="font-normal italic">Resume</em>
                  </h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
                    Open the PDF in a new tab or download a copy directly for offline review.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <m.a
                    href={filePath}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Open Karun's resume PDF in a new tab"
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#F4511E] px-7 text-sm font-semibold text-white transition-colors hover:bg-[#D94314] focus-visible-ring"
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    Open Resume <span aria-hidden="true">&rarr;</span>
                  </m.a>
                  <m.a
                    href={filePath}
                    download
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-foreground/30 bg-transparent px-6 text-sm font-semibold text-foreground transition-colors hover:border-foreground hover:bg-secondary focus-visible-ring"
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    Download PDF <span aria-hidden="true">&darr;</span>
                  </m.a>
                </div>
              </div>
            </div>
          ) : (
            <div className="material-medium rounded-lg p-8">
              <div className="rounded-md border border-dashed border-border px-6 py-14 text-center">
                <m.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={springCard}
                  className="font-heading text-lg font-bold text-foreground"
                >
                  Karun&apos;s resume is currently unavailable.
                </m.p>
                <m.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...springCard, delay: 0.05 }}
                  className="mt-2 text-sm text-muted-foreground"
                >
                  The PDF has not been added yet. Please check back later.
                </m.p>
              </div>
            </div>
          )}
        </m.div>
      </div>
    </section>
  );
}
