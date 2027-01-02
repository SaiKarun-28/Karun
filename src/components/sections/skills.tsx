"use client";

import { m } from "motion/react";
import skillsData from "@/content/skills.json";

interface SkillGroup {
  category: string;
  items: Array<{ name: string; evidence: string[] }>;
}

const springConfig = { type: "spring", stiffness: 280, damping: 28, mass: 1 } as const;

export function Skills() {
  const groups: SkillGroup[] = (skillsData as { groups: SkillGroup[] }).groups;

  return (
    <section className="scroll-mt-24 border-t border-border bg-secondary/40 px-4 py-16 sm:px-6 sm:py-24">
      <div className="section-shell">
        <div className="mb-12">
          <div className="section-accent mb-3">
            <span className="section-kicker shrink-0 text-[#C83C12]">03 / Capabilities</span>
            <h2 className="min-w-0 font-heading text-[clamp(1.9rem,3.4vw,2.6rem)] font-bold tracking-[-0.025em] text-foreground sm:shrink-0">
              Skills &amp; <em className="font-normal italic text-[#F4511E]">Technologies</em>
            </h2>
            <span className="rule" aria-hidden="true" />
          </div>
          <p className="max-w-xl text-[15.5px] text-muted-foreground">
            The languages, analytics tools, machine-learning methods, and AI automation frameworks behind the work.
          </p>
        </div>

        <div className="divide-y divide-border border-y border-border">
          {groups.map((group, groupIndex) => (
            <m.div
              key={group.category}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ ...springConfig, delay: groupIndex * 0.04 }}
              className="grid grid-cols-1 gap-4 py-7 md:grid-cols-[0.38fr_0.62fr] md:items-center md:gap-8"
            >
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-xs font-medium text-[#C83C12]">
                  0{groupIndex + 1}
                </span>
                <h3 className="font-heading text-xl font-bold text-foreground sm:text-[22px]">
                  {group.category}
                </h3>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {group.items.map((item) => (
                  <span
                    key={item.name}
                    className="inline-flex items-center rounded-full border border-border bg-card px-4 py-1.5 text-[13.5px] font-medium text-foreground transition-colors hover:border-[#F4511E] hover:text-[#C83C12]"
                  >
                    {item.name}
                  </span>
                ))}
              </div>
            </m.div>
          ))}
        </div>
      </div>
    </section>
  );
}
