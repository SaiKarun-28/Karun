"use client";

import { m } from "motion/react";
import skillsData from "@/content/skills.json";

interface SkillGroup {
  category: string;
  items: Array<{ name: string; evidence: string[] }>;
}

const springConfig = { type: "spring", stiffness: 280, damping: 26, mass: 1 } as const;
const springCard = { type: "spring", stiffness: 300, damping: 25, mass: 0.8 } as const;

export function Skills() {
  const groups: SkillGroup[] = (skillsData as { groups: SkillGroup[] }).groups;

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.03 } },
  };

  const groupVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: springConfig },
  };

  const itemVariants = {
    hidden: { opacity: 0, scale: 0.9 },
    visible: { opacity: 1, scale: 1, transition: springCard },
  };

  return (
    <section className="scroll-mt-24 border-t border-border/40 px-4 py-20 sm:px-6 sm:py-28">
      <div className="section-shell">
        <m.div
          variants={groupVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          className="mb-14"
        >
          <div className="section-accent mb-4">
            <h2 className="font-heading text-3xl font-bold tracking-[var(--tracking-display)] leading-[var(--leading-display)] text-foreground sm:text-4xl">
              Technical Focus
            </h2>
            <span className="rule" aria-hidden="true" />
          </div>
          <p className="text-muted-foreground">
            The tools and methods behind the projects below.
          </p>
        </m.div>

        <m.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.1 }}
          className="grid gap-10 lg:grid-cols-2"
        >
          {groups.map((group, groupIndex) => (
            <m.div key={group.category} variants={groupVariants} custom={groupIndex}>
              <div className="section-accent mb-6">
                <h3 className="text-xl font-semibold text-foreground font-heading">{group.category}</h3>
                <span className="rule" aria-hidden="true" />
              </div>
              <div className="flex flex-wrap gap-3">
                {group.items.map((item, itemIndex) => (
                  <m.span
                    key={item.name}
                    variants={itemVariants}
                    custom={groupIndex * 10 + itemIndex}
                    whileHover={{ scale: 1.05, y: -1, transition: springCard }}
                    whileTap={{ scale: 0.95, transition: { type: "spring", stiffness: 500, damping: 35, mass: 0.7 } }}
                    className="rounded-full border border-black/[0.08] bg-white px-3.5 py-1.5 text-[13px] font-medium text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors hover:border-primary/40 hover:text-primary"
                  >
                    {item.name}
                  </m.span>
                ))}
              </div>
            </m.div>
          ))}
        </m.div>
      </div>
    </section>
  );
}
