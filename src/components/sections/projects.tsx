"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { m, AnimatePresence } from "motion/react";
import { Card, CardHeader, CardContent, CardFooter } from "@/components/ui/card";
import projectsData from "@/content/projects.json";

interface Project {
  id: string;
  name: string;
  description?: string;
  primaryLanguage?: string;
  topics?: string[];
  url?: string;
  category?: string;
  featured?: boolean;
  published?: boolean;
  archived?: boolean;
  demoUrl?: string | null;
  readmeSummary?: string | null;
  lastUpdatedAt?: string;
}

const ALL_CATEGORIES = "All";
const INITIAL_VISIBLE_COUNT = 3;

const springConfig = { type: "spring", stiffness: 280, damping: 28, mass: 1 } as const;
const springCard = { type: "spring", stiffness: 300, damping: 26, mass: 0.8 } as const;
const springQuick = { type: "spring", stiffness: 400, damping: 30, mass: 0.7 } as const;

export function Projects() {
  const all: Project[] = useMemo(
    () =>
      ((projectsData as { projects: Project[] }).projects ?? []).filter(
        (p) => p.published !== false && !p.archived
      ),
    []
  );
  const categories = useMemo(() => {
    const distinct = Array.from(
      new Set(all.map((p) => p.category?.trim() || "Uncategorized"))
    );
    return [ALL_CATEGORIES, ...distinct];
  }, [all]);

  const [selectedCategory, setSelectedCategory] = useState(ALL_CATEGORIES);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_COUNT);

  const visible = useMemo(() => {
    const filtered =
      selectedCategory === ALL_CATEGORIES
        ? all
        : all.filter((p) => (p.category?.trim() || "Uncategorized") === selectedCategory);
    return [...filtered].sort((a, b) => Number(b.featured ?? false) - Number(a.featured ?? false));
  }, [all, selectedCategory]);

  const shown = visible.slice(0, visibleCount);
  const hasMore = visibleCount < visible.length;

  return (
    <section className="scroll-mt-24 border-t border-border bg-secondary/40 px-4 py-16 sm:px-6 sm:py-24">
      <div className="section-shell">
        <div className="section-accent mb-4">
          <span className="section-kicker shrink-0 text-[#C83C12]">05 / Archive</span>
          <h2 className="shrink-0 font-heading text-[clamp(1.9rem,3.4vw,2.6rem)] font-bold tracking-[-0.025em] text-foreground">
            Projects
          </h2>
          <span className="rule" aria-hidden="true" />
        </div>
        <p className="mb-8 max-w-2xl text-[15.5px] text-muted-foreground">
          Verified work with working repository links. Filter by category or open a
          project to see its details.
        </p>

        <div
          className="mb-10 flex flex-wrap gap-2"
          role="group"
          aria-label="Filter projects by category"
        >
          {categories.map((category) => {
            const pressed = selectedCategory === category;
            const count =
              category === ALL_CATEGORIES
                ? all.length
                : all.filter((p) => (p.category?.trim() || "Uncategorized") === category).length;
            return (
              <m.button
                key={category}
                type="button"
                aria-pressed={pressed}
                aria-label={`${category} (${count} ${count === 1 ? "project" : "projects"})`}
                onClick={() => {
                  setSelectedCategory(category);
                  setExpandedId(null);
                  setVisibleCount(INITIAL_VISIBLE_COUNT);
                }}
                whileHover={pressed ? undefined : { y: -1, transition: springQuick }}
                whileTap={{ scale: 0.98, transition: springQuick }}
                className={`min-h-[40px] rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors focus-visible-ring ${
                  pressed
                    ? "bg-[#171717] text-[#FAF6F0]"
                    : "border border-border bg-card text-muted-foreground hover:border-foreground hover:text-foreground"
                }`}
              >
                {category}{" "}
                <span aria-hidden="true" className={pressed ? "text-[#F4511E]" : "opacity-65"}>
                  ({count})
                </span>
              </m.button>
            );
          })}
        </div>

        {visible.length === 0 ? (
          <p className="text-muted-foreground">No projects in this category yet.</p>
        ) : (
          <>
            <AnimatePresence mode="wait">
              <m.div
                key={selectedCategory}
                id="projects-grid"
                className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.25 }}
              >
                {shown.map((project, index) => {
                  const expanded = expandedId === project.id;
                  const detailId = `project-detail-${project.id}`;
                  const topics = project.topics ?? [];
                  return (
                    <m.div
                      key={project.id}
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ ...springCard, delay: Math.min(index, 5) * 0.04 }}
                    >
                      <Card padded elevated material="editorial" className="group rounded-lg hover-glow-teal">
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-medium text-[#C83C12]">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          {project.featured && (
                            <span className="inline-flex items-center gap-1.5 rounded-sm border border-[#F4511E]/35 bg-[#F4511E]/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#C83C12]">
                              <span className="h-1.5 w-1.5 rounded-full bg-[#F4511E]" aria-hidden="true" />
                              Featured
                            </span>
                          )}
                        </div>
                        <CardHeader
                          title={project.name}
                          description={project.primaryLanguage || project.category}
                        />
                        <CardContent>
                          {project.description && (
                            <p className="mb-3 text-sm leading-relaxed text-muted-foreground line-clamp-3">
                              {project.description}
                            </p>
                          )}
                          {topics.length > 0 && (
                            <div className="mb-2 flex flex-wrap gap-1.5">
                              {topics.slice(0, 5).map((topic) => (
                                <span
                                  key={topic}
                                  className="rounded-sm border border-border bg-secondary/70 px-2 py-0.5 text-[11.5px] text-foreground/85"
                                >
                                  {topic}
                                </span>
                              ))}
                              {topics.length > 5 && (
                                <span className="rounded-sm border border-border bg-secondary/70 px-2 py-0.5 text-[11.5px] text-muted-foreground">
                                  +{topics.length - 5} more
                                </span>
                              )}
                            </div>
                          )}
                          <AnimatePresence>
                            {expanded && (
                              <m.div
                                key="expanded"
                                id={detailId}
                                role="region"
                                aria-label={`Details for ${project.name}`}
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={springCard}
                                className="mb-3 space-y-2.5 overflow-hidden rounded-md border border-border bg-secondary/60 p-4 text-sm text-muted-foreground"
                              >
                                <p className="leading-relaxed">
                                  {project.readmeSummary || project.description || "No further details available."}
                                </p>
                                <dl className="space-y-1.5 border-t border-border pt-2.5 text-xs">
                                  {project.category && (
                                    <div className="flex gap-2">
                                      <dt className="font-semibold text-foreground">Category</dt>
                                      <dd>{project.category}</dd>
                                    </div>
                                  )}
                                  {project.primaryLanguage && (
                                    <div className="flex gap-2">
                                      <dt className="font-semibold text-foreground">Primary language</dt>
                                      <dd>{project.primaryLanguage}</dd>
                                    </div>
                                  )}
                                  {project.lastUpdatedAt && (
                                    <div className="flex gap-2">
                                      <dt className="font-semibold text-foreground">Last updated</dt>
                                      <dd>{project.lastUpdatedAt}</dd>
                                    </div>
                                  )}
                                </dl>
                                {project.demoUrl && (
                                  <Link
                                    href={project.demoUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="editorial-link inline-flex items-center gap-1 text-sm font-semibold text-[#C83C12]"
                                  >
                                    View live demo <span aria-hidden="true">&rarr;</span>
                                  </Link>
                                )}
                              </m.div>
                            )}
                          </AnimatePresence>
                        </CardContent>
                        <CardFooter>
                          <div className="flex w-full flex-wrap items-center justify-between gap-3">
                            <button
                              type="button"
                              aria-expanded={expanded}
                              aria-controls={detailId}
                              onClick={() => setExpandedId(expanded ? null : project.id)}
                              className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-foreground transition-colors hover:text-[#C83C12] focus-visible-ring rounded-sm"
                            >
                              {expanded ? "Hide details" : "Details"}
                              <span aria-hidden="true">{expanded ? "▲" : "▼"}</span>
                            </button>
                            {project.url && (
                              <Link
                                href={project.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-[#C83C12] hover:underline focus-visible-ring rounded-sm"
                              >
                                View on GitHub <span aria-hidden="true">&rarr;</span>
                              </Link>
                            )}
                          </div>
                        </CardFooter>
                      </Card>
                    </m.div>
                  );
                })}
              </m.div>
            </AnimatePresence>
            {visible.length > INITIAL_VISIBLE_COUNT && (
              <m.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...springConfig, delay: 0.15 }}
                className="mt-10 flex justify-center"
              >
                <button
                  type="button"
                  disabled={!hasMore}
                  aria-expanded={!hasMore}
                  aria-controls="projects-grid"
                  onClick={() => setVisibleCount(visible.length)}
                  className="min-h-[44px] rounded-full border border-foreground/30 bg-card px-7 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-foreground hover:bg-secondary disabled:cursor-default disabled:opacity-50 focus-visible-ring"
                >
                  {hasMore
                    ? `Load more (${visible.length - visibleCount} more)`
                    : "All projects shown"}
                </button>
              </m.div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
