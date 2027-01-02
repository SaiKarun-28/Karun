"use client";

import Link from "next/link";
import { m } from "motion/react";
import { ProjectArtwork } from "@/components/ui/project-artwork";
import projectsData from "@/content/projects.json";

interface Project {
  id: string;
  repository?: string;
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

/** Verified highlights pulled directly from each project's README in src/content/projects.json */
const VERIFIED_HIGHLIGHTS: Record<string, string[]> = {
  "diabetes-risk-predictor-streamlit": [
    "0.906 Test ROC-AUC",
    "0.8267 Test Accuracy",
    "15,000 synthetic records",
  ],
  Research_Agent: [
    "LangChain + Groq LLMs",
    "DuckDuckGo & Wikipedia tools",
    "Pydantic validated output",
  ],
  "Tech-news-summarizer": [
    "HuggingFace BART model",
    "ROUGE metric evaluation",
  ],
};

export function FeaturedProjects() {
  const raw: Project[] = ((projectsData as { projects: Project[] }).projects ?? []).filter(
    (p) => p.featured && p.published !== false && !p.archived,
  );

  // Put the strongest case study with verified quantitative metrics first as the lead spread
  const all = [...raw].sort((a, b) => {
    if (a.repository === "diabetes-risk-predictor-streamlit") return -1;
    if (b.repository === "diabetes-risk-predictor-streamlit") return 1;
    return 0;
  });

  const lead = all[0];
  const secondary = all.slice(1);

  return (
    <section className="scroll-mt-24 border-t border-border px-4 py-16 sm:px-6 sm:py-24">
      <div className="section-shell">
        <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="section-accent min-w-0 flex-1">
            <h2 className="min-w-0 font-heading text-[clamp(1.9rem,3.4vw,2.6rem)] font-bold tracking-[-0.025em] text-foreground sm:shrink-0">
              Featured <em className="font-normal italic text-[#F4511E]">Projects</em>
            </h2>
            <span className="rule" aria-hidden="true" />
          </div>
          <Link
            href="#projects"
            onClick={(event) => {
              event.preventDefault();
              document
                .getElementById("projects")
                ?.scrollIntoView({ behavior: "smooth", block: "start" });
              window.history.replaceState(null, "", "/#projects");
            }}
            className="editorial-link inline-flex shrink-0 items-center gap-1.5 self-start text-sm font-semibold text-foreground transition-colors hover:text-[#C83C12] sm:self-center focus-visible-ring rounded-sm"
          >
            View All Projects <span aria-hidden="true">&rarr;</span>
          </Link>
        </div>

        <m.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ type: "spring", stiffness: 260, damping: 28, mass: 1 }}
          className="space-y-6"
        >
          {/* Lead editorial case-study spread */}
          {lead && (
            <article className="group overflow-hidden rounded-lg border border-border bg-card transition-all duration-300 hover:border-foreground hover:shadow-[0_14px_34px_rgba(23,23,23,0.08)]">
              <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr]">
                <ProjectArtwork repository={lead.repository} variant="lead" />

                <div className="flex flex-col p-6 sm:p-8 lg:p-10">
                  <div className="mb-3 flex flex-wrap items-center gap-2.5 text-[11.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    <span className="text-[#C83C12]">01 / Case Study</span>
                    {lead.category && (
                      <>
                        <span className="text-border" aria-hidden="true">
                          &middot;
                        </span>
                        <span>{lead.category}</span>
                      </>
                    )}
                  </div>

                  <h3 className="font-heading text-2xl font-bold tracking-[-0.02em] text-foreground transition-colors group-hover:text-[#C83C12] sm:text-3xl">
                    {lead.name}
                  </h3>

                  {lead.description && (
                    <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                      {lead.description}
                    </p>
                  )}

                  {lead.repository && VERIFIED_HIGHLIGHTS[lead.repository] && (
                    <ul className="mt-5 flex flex-wrap gap-2">
                      {VERIFIED_HIGHLIGHTS[lead.repository].map((item) => (
                        <li
                          key={item}
                          className="rounded-sm border border-border bg-secondary/70 px-2.5 py-1 text-[12px] font-medium text-foreground"
                        >
                          {item}
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="mt-auto flex items-center justify-between gap-4 border-t border-border pt-5 mt-8">
                    <div className="flex flex-wrap items-center gap-4">
                      {lead.url && (
                        <Link
                          href={lead.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="editorial-link inline-flex items-center gap-1.5 text-sm font-semibold text-foreground transition-colors hover:text-[#C83C12] focus-visible-ring rounded-sm"
                        >
                          GitHub Repository
                        </Link>
                      )}
                      {lead.demoUrl && (
                        <Link
                          href={lead.demoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="editorial-link inline-flex items-center gap-1.5 text-sm font-semibold text-[#C83C12] focus-visible-ring rounded-sm"
                        >
                          Live Demo
                        </Link>
                      )}
                    </div>

                    {lead.url && (
                      <Link
                        href={lead.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${lead.name} on GitHub`}
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-foreground/30 text-foreground transition-all group-hover:border-[#F4511E] group-hover:bg-[#F4511E] group-hover:text-white focus-visible-ring"
                      >
                        <span aria-hidden="true">&rarr;</span>
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </article>
          )}

          {/* Supporting featured projects row */}
          {secondary.length > 0 && (
            <div className="grid gap-6 md:grid-cols-2">
              {secondary.map((project, idx) => {
                const highlights =
                  (project.repository && VERIFIED_HIGHLIGHTS[project.repository]) || [];
                const indexLabel = `0${idx + 2}`;
                return (
                  <article
                    key={project.id}
                    className="group flex h-full flex-col overflow-hidden rounded-lg border border-border bg-card transition-all duration-300 hover:-translate-y-1 hover:border-foreground hover:shadow-[0_14px_30px_rgba(23,23,23,0.07)]"
                  >
                    <ProjectArtwork repository={project.repository} variant="card" />

                    <div className="flex flex-1 flex-col p-6">
                      <div className="mb-2.5 flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                        <span className="text-[#C83C12]">{indexLabel}</span>
                        {project.category && (
                          <>
                            <span className="text-border" aria-hidden="true">
                              &middot;
                            </span>
                            <span>{project.category}</span>
                          </>
                        )}
                        {project.primaryLanguage && (
                          <>
                            <span className="text-border" aria-hidden="true">
                              &middot;
                            </span>
                            <span>{project.primaryLanguage}</span>
                          </>
                        )}
                      </div>

                      <h3 className="font-heading text-[22px] font-bold tracking-[-0.02em] text-foreground transition-colors group-hover:text-[#C83C12]">
                        {project.name}
                      </h3>

                      {project.description && (
                        <p className="mt-2 text-sm leading-relaxed text-muted-foreground line-clamp-3">
                          {project.description}
                        </p>
                      )}

                      {highlights.length > 0 && (
                        <ul className="mt-4 flex flex-wrap gap-1.5">
                          {highlights.map((item) => (
                            <li
                              key={item}
                              className="rounded-sm border border-border bg-secondary/60 px-2 py-0.5 text-[11.5px] text-foreground/90"
                            >
                              {item}
                            </li>
                          ))}
                        </ul>
                      )}

                      <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-4 mt-6">
                        <div className="flex items-center gap-4">
                          {project.url && (
                            <Link
                              href={project.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="editorial-link text-xs font-semibold uppercase tracking-[0.06em] text-foreground transition-colors hover:text-[#C83C12] focus-visible-ring rounded-sm"
                            >
                              GitHub
                            </Link>
                          )}
                          {project.demoUrl && (
                            <Link
                              href={project.demoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="editorial-link text-xs font-semibold uppercase tracking-[0.06em] text-[#C83C12] focus-visible-ring rounded-sm"
                            >
                              Live Demo
                            </Link>
                          )}
                        </div>

                        {project.url && (
                          <Link
                            href={project.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open ${project.name} on GitHub`}
                            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-foreground/30 text-foreground transition-all group-hover:border-[#F4511E] group-hover:bg-[#F4511E] group-hover:text-white focus-visible-ring"
                          >
                            <span aria-hidden="true">&rarr;</span>
                          </Link>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </m.div>
      </div>
    </section>
  );
}
