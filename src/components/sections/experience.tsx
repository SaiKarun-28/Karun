"use client";

import { m } from "motion/react";
import milestonesData from "@/content/milestones.json";

interface Milestone {
  id: string;
  type: "internship" | "education" | string;
  title: string;
  organization?: string;
  institution?: string;
  period?: string;
  details?: string;
  sourceUrl?: string;
  requiresOwnerConfirmation?: boolean;
}

const springConfig = { type: "spring", stiffness: 280, damping: 28, mass: 1 } as const;

export function Experience() {
  const milestones: Milestone[] =
    (milestonesData as { milestones: Milestone[] }).milestones ?? [];

  const internships = milestones.filter((item) => item.type === "internship");
  const education = milestones.filter((item) => item.type === "education");

  return (
    <section className="scroll-mt-24 border-t border-border px-4 py-16 sm:px-6 sm:py-24">
      <div className="section-shell">
        <div className="mb-12">
          <div className="section-accent mb-3">
            <span className="section-kicker shrink-0 text-[#C83C12]">04 / Timeline</span>
            <h2 className="min-w-0 font-heading text-[clamp(1.9rem,3.4vw,2.6rem)] font-bold tracking-[-0.025em] text-foreground sm:shrink-0">
              Experience &amp; <em className="font-normal italic text-[#F4511E]">Education</em>
            </h2>
            <span className="rule" aria-hidden="true" />
          </div>
          <p className="max-w-xl text-[15.5px] text-muted-foreground">
            Internships and academic foundation sourced from portfolio records.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1.25fr_0.75fr] lg:gap-16">
          {/* Internships Timeline */}
          <div>
            <p className="section-kicker mb-6">Internships</p>
            <ol className="relative space-y-8 border-l border-border pl-6 sm:pl-8">
              {internships.map((item, idx) => (
                <m.li
                  key={item.id}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ ...springConfig, delay: idx * 0.06 }}
                  className="relative"
                >
                  <span
                    className="absolute -left-[29px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-background bg-[#F4511E] sm:-left-[37px]"
                    aria-hidden="true"
                  />
                  {item.period && (
                    <p className="font-mono text-xs font-medium uppercase tracking-[0.06em] text-[#C83C12]">
                      {item.period}
                    </p>
                  )}
                  <h3 className="mt-1.5 font-heading text-xl font-bold text-foreground sm:text-2xl">
                    {item.title}
                  </h3>
                  {item.organization && (
                    <p className="mt-1 text-sm font-medium text-foreground/80">
                      {item.organization}
                    </p>
                  )}
                  {item.details && (
                    <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                      {item.details}
                    </p>
                  )}
                </m.li>
              ))}
            </ol>
          </div>

          {/* Education */}
          <div className="border-t border-border pt-8 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10">
            <p className="section-kicker mb-6">Education</p>
            <div className="space-y-6">
              {education.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-border bg-card p-6"
                >
                  {item.period && (
                    <p className="font-mono text-xs font-medium uppercase tracking-[0.06em] text-[#C83C12]">
                      {item.period}
                    </p>
                  )}
                  <h3 className="mt-2 font-heading text-xl font-bold text-foreground">
                    {item.title}
                  </h3>
                  {item.institution && (
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                      {item.institution}
                    </p>
                  )}
                  {item.details && (
                    <p className="mt-4 inline-block rounded-sm border border-border bg-secondary/70 px-2.5 py-1 font-mono text-xs font-medium text-foreground">
                      {item.details}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
