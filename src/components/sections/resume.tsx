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
    <section id="resume" className="scroll-mt-24 border-t border-border/40 px-4 py-20 sm:px-6 sm:py-28">
      <div className="section-shell max-w-5xl">
        <div className="section-accent mb-14">
          <h2 className="font-heading text-3xl font-bold tracking-[var(--tracking-display)] leading-[var(--leading-display)] text-foreground sm:text-4xl">
            Resume
          </h2>
          <span className="rule" aria-hidden="true" />
        </div>

        <m.div
          initial={{ opacity: 0, y: 30, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={springCard}
        >
          {available && filePath ? (
            <div className="material-medium rounded-2xl p-8 sm:p-12 text-center glow-teal">
              <p className="font-medium text-foreground">Karun&apos;s resume</p>
              <p className="mt-2 text-sm text-muted-foreground">
                Click to open the PDF in a new tab.
              </p>
              <m.a
                href={filePath}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open Karun&apos;s resume PDF in a new tab"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...springCard, delay: 0.1 }}
                className="mt-4 inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-primary px-8 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible-ring"
              >
                Open Resume <span aria-hidden="true">&rarr;</span>
              </m.a>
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
