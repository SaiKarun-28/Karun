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
    <section id="featured-projects" className="scroll-mt-24 border-t border-border/40 px-4 py-20 sm:px-6 sm:py-28">
      <div className="section-shell">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 mb-12">
          <div>
            <p className="section-kicker mb-2">Featured</p>
            <h2 className="font-heading text-2xl font-bold tracking-[var(--tracking-display)] leading-[var(--leading-display)] text-foreground sm:text-3xl">
              Featured Projects
            </h2>
          </div>
          <Link
            href="#projects"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border/60 bg-[#0A0C12]/60 px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary focus-visible-ring"
          >
            View All Projects <span aria-hidden="true">→</span>
          </Link>
        </div>

        <m.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 280, damping: 26, mass: 1 }}
          className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {all.map((project) => {
            const topics = project.topics ?? [];
            const chips = [project.primaryLanguage, project.category, ...topics].filter(Boolean);
            return (
              <m.div
                key={project.id}
                className="group"
              >
                <div className="material-medium rounded-2xl p-6 sm:p-7 hover-glow-teal relative overflow-hidden">
                  <span className="absolute top-3 left-3 h-px w-8 bg-primary group-hover:w-full transition-all duration-300" aria-hidden="true" />
                  <div className="relative z-10">
                    <p className="text-[.7rem] font-mono font-bold text-primary tracking-wider uppercase mb-2">
                      {project.category}
                    </p>
                    <h3 className="text-xl font-bold text-foreground group-hover:text-primary transition-colors">
                      {project.name}
                    </h3>
                    {project.description && (
                      <p className="mt-3 text-sm leading-relaxed text-muted-foreground line-clamp-2">
                        {project.description}
                      </p>
                    )}
                    {chips.length > 0 && (
                      <div className="mt-5 flex flex-wrap gap-2">
                        {chips.map((chip) => (
                          <span
                            key={chip}
                            className="rounded-md border border-border/60 bg-[#0A0C12]/50 px-2.5 py-1 text-xs font-mono text-muted-foreground"
                          >
                            {chip}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-3">
                      {project.url && (
                        <Link
                          href={project.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-border/60 bg-[#0A0C12]/50 px-3.5 py-2 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
                        >
                          View on GitHub <span aria-hidden="true">→</span>
                        </Link>
                      )}
                      {project.demoUrl && (
                        <Link
                          href={project.demoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-border/60 bg-[#0A0C12]/50 px-3.5 py-2 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
                        >
                          Live Demo <span aria-hidden="true">→</span>
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </m.div>
            );
          })}
        </m.div>
      </div>
    </section>
  );
}
