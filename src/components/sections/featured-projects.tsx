"use client";

import Link from "next/link";
import { m } from "motion/react";
import projectsData from "@/content/projects.json";

interface Project {
  id: string;
  name: string;
  description?: string;
  primaryLanguage?: string;
  topics?: string[];
  category?: string;
  url?: string;
  demoUrl?: string | null;
  featured?: boolean;
  published?: boolean;
  archived?: boolean;
}

export function FeaturedProjects() {
  const all: Project[] = ((projectsData as { projects: Project[] }).projects ?? []).filter(
    (p) => p.featured && p.published !== false && !p.archived,
  );

  return (
    <section className="scroll-mt-24 px-4 py-16 sm:px-6 sm:py-24">
      <div className="section-shell">
        <div className="mb-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="w-full">
            <div className="section-accent mb-3">
              <p className="section-kicker shrink-0">01 / Selected Work</p>
              <span className="rule" aria-hidden="true" />
            </div>
            <h2 className="font-heading text-3xl font-bold tracking-[var(--tracking-display)] leading-[var(--leading-display)] text-foreground sm:text-4xl">
              Featured Projects
            </h2>
          </div>
          <Link
            href="#projects"
            onClick={(event) => {
              event.preventDefault();
              document.getElementById("projects")?.scrollIntoView({ behavior: "smooth", block: "start" });
              window.history.replaceState(null, "", "/#projects");
            }}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-medium text-muted-foreground transition-colors hover:text-primary focus-visible-ring"
          >
            View All Projects <span aria-hidden="true">→</span>
          </Link>
        </div>

        <m.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ type: "spring", stiffness: 280, damping: 26, mass: 1 }}
          className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {all.map((project) => {
            const topics = project.topics ?? [];
            const chips = [project.primaryLanguage, ...topics].filter(Boolean).slice(0, 4);
            return (
              <m.article
                key={project.id}
                className="group h-full"
                whileHover={{ y: -4 }}
                transition={{ type: "spring", stiffness: 320, damping: 26 }}
              >
                <div className="material-medium hover-glow-teal relative flex h-full flex-col overflow-hidden rounded-2xl p-6 sm:p-7">
                  <div className="relative z-10 flex flex-1 flex-col">
                    {project.category && (
                      <p className="mb-2.5 text-[12px] font-medium text-muted-foreground">
                        {project.category}
                      </p>
                    )}
                    <h3 className="text-[19px] font-semibold tracking-[-0.02em] text-foreground transition-colors group-hover:text-primary">
                      {project.name}
                    </h3>
                    {project.description && (
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground line-clamp-3">
                        {project.description}
                      </p>
                    )}
                    {chips.length > 0 && (
                      <div className="mt-5 flex flex-wrap gap-1.5">
                        {chips.map((chip) => (
                          <span
                            key={chip}
                            className="rounded-full bg-[#F5F5F7] px-2.5 py-0.5 text-[12px] text-muted-foreground"
                          >
                            {chip}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="mt-auto flex items-center justify-between gap-3 border-t border-border/50 pt-4 mt-6">
                      {project.url && (
                        <Link
                          href={project.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground transition-colors hover:text-primary focus-visible-ring"
                        >
                          GitHub <span aria-hidden="true">→</span>
                        </Link>
                      )}
                      {project.demoUrl && (
                        <Link
                          href={project.demoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-primary transition-colors hover:text-primary/80 focus-visible-ring"
                        >
                          Live Demo <span aria-hidden="true">→</span>
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </m.article>
            );
          })}
        </m.div>
      </div>
    </section>
  );
}
