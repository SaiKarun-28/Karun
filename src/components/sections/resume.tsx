"use client";

import { m } from "motion/react";
import profileData from "@/content/profile.json";

interface ProfileData {
  resume?: { available?: boolean; filePath?: string | null };
}

const springCard = { type: "spring", stiffness: 300, damping: 25, mass: 0.8 } as const;

export function Resume() {
  const profile = profileData as unknown as ProfileData;
  const filePath = profile.resume?.filePath ?? null;
  const available = Boolean(profile.resume?.available && filePath);

  return (
    <section className="scroll-mt-24 border-t border-border/40 px-4 py-20 sm:px-6 sm:py-28">
      <div className="section-shell max-w-5xl">
        <div className="section-accent mb-14">
          <h2 className="font-heading text-3xl font-bold tracking-[var(--tracking-display)] leading-[var(--leading-display)] text-foreground sm:text-4xl">
            Resume
          </h2>
          <span className="rule" aria-hidden="true" />
        </div>

        <m.div
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={springCard}
        >
          {available && filePath ? (
            <div className="material-medium rounded-2xl p-8 sm:p-12 text-center glow-teal">
              <p className="font-medium text-foreground">Karun&apos;s resume</p>
              <p className="mt-2 text-sm text-muted-foreground">
                Open the PDF in a new tab or download a copy directly.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <m.a
                  href={filePath}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Open Karun's resume PDF in a new tab"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-7 text-[15px] font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible-ring"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.98 }}
                >
                  Open Resume <span aria-hidden="true">&rarr;</span>
                </m.a>
                <m.a
                  href={filePath}
                  download
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-black/[0.12] bg-white px-6 text-[15px] font-medium text-foreground transition-colors hover:bg-[#F5F5F7] focus-visible-ring"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.98 }}
                >
                  Download PDF
                </m.a>
              </div>
            </div>
          ) : (
            <div className="material-medium rounded-2xl p-8">
              <div className="rounded-xl border border-dashed border-border/60 px-6 py-14 text-center">
                <m.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={springCard}
                  className="font-medium text-foreground"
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
