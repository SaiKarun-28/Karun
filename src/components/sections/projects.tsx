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

const springConfig = { type: "spring", stiffness: 280, damping: 26, mass: 1 } as const;
const springCard = { type: "spring", stiffness: 300, damping: 25, mass: 0.8 } as const;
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

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.05 },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30, scale: 0.95 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: springCard,
    },
  };

  const filterVariants = {
    hidden: { opacity: 0, scale: 0.9 },
    visible: { opacity: 1, scale: 1, transition: springQuick },
  };

  return (
    <section className="scroll-mt-24 border-t border-border/40 px-4 py-20 sm:px-6 sm:py-28">
      <div className="section-shell">
        <div className="section-accent mb-10">
          <h2 className="font-heading text-3xl font-bold tracking-[var(--tracking-display)] leading-[var(--leading-display)] text-foreground sm:text-4xl">
            Projects
          </h2>
          <span className="rule" aria-hidden="true" />
        </div>
        <p className="text-muted-foreground mb-2">
          Verified work with working repository links. Filter by category or open a
          project to see its details.
        </p>

        <AnimatePresence mode="wait">
          <m.div
            key={selectedCategory}
            className="flex flex-wrap gap-2 mb-10"
            role="group"
            aria-label="Filter projects by category"
            initial="hidden"
            animate="visible"
            exit="hidden"
            variants={filterVariants}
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
                  variants={filterVariants}
                  whileHover={pressed ? undefined : { scale: 1.02, transition: springQuick }}
                  whileTap={{ scale: 0.97, transition: springQuick }}
                  className={`min-h-[44px] rounded-full px-4 py-2 text-sm font-medium transition-all ${
                    pressed
                      ? "bg-primary text-primary-foreground shadow-[0_0_0_1px_rgba(20,184,166,0.3)]"
                      : "border border-border bg-[#0A0C12]/50 text-muted-foreground hover:text-primary hover:border-primary/50 hover:bg-[#101218]"
                  }`}
                >
                  {category}{" "}
                  <span aria-hidden="true" className="opacity-70">
                    ({count})
                  </span>
                </m.button>
              );
            })}
          </m.div>
        </AnimatePresence>

        {visible.length === 0 ? (
          <p className="text-muted-foreground">No projects in this category yet.</p>
        ) : (
          <>
            <AnimatePresence mode="popLayout">
              <m.div
                key={selectedCategory}
                id="projects-grid"
                className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3"
                variants={containerVariants}
                initial="hidden"
                animate="visible"
              >
                {shown.map((project, index) => {
                  const expanded = expandedId === project.id;
                  const detailId = `project-detail-${project.id}`;
                  const topics = project.topics ?? [];
                  return (
                    <m.div key={project.id} variants={itemVariants} custom={index}>
                      <Card padded elevated material="medium" className="rounded-2xl hover-glow-teal">
                        <CardHeader
                          title={project.name}
                          description={project.primaryLanguage || project.category}
                        />
                        <CardContent>
                          {project.featured && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary mb-3">
                              <span className="relative flex h-1.5 w-1.5">
                                <span className="absolute inline-flex h-full w-full animate-pulse rounded-full bg-primary opacity-75" />
                                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-primary" />
                              </span>
                              Featured
                            </span>
                          )}
                          {project.description && (
                            <p className="text-sm text-muted-foreground mb-4 line-clamp-3">
                              {project.description}
                            </p>
                          )}
                          {topics.length > 0 && (
                            <div className="flex flex-wrap gap-2 mb-4">
                              {topics.slice(0, 5).map((topic) => (
                                <span
                                  key={topic}
                                  className="rounded-md border border-border/60 bg-[#0A0C12]/50 px-2.5 py-1 text-xs font-mono text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
                                >
                                  {topic}
                                </span>
                              ))}
                              {topics.length > 5 && (
                                <span className="rounded-md border border-border/60 bg-[#0A0C12]/50 px-2.5 py-1 text-xs font-mono text-muted-foreground">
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
                                initial={{ opacity: 0, height: 0, y: -10 }}
                                animate={{ opacity: 1, height: "auto", y: 0 }}
                                exit={{ opacity: 0, height: 0, y: -10 }}
                                transition={springCard}
                                className="mb-4 rounded-xl border border-border/60 bg-[#101218]/60 p-4 text-sm text-muted-foreground space-y-2"
                              >
                                <p>{project.readmeSummary || project.description || "No further details available."}</p>
                                <dl className="space-y-1 text-xs">
                                  {project.category && (
                                    <div className="flex gap-2">
                                      <dt className="font-medium text-foreground">Category</dt>
                                      <dd>{project.category}</dd>
                                    </div>
                                  )}
                                  {project.primaryLanguage && (
                                    <div className="flex gap-2">
                                      <dt className="font-medium text-foreground">Primary language</dt>
                                      <dd>{project.primaryLanguage}</dd>
                                    </div>
                                  )}
                                  {project.lastUpdatedAt && (
                                    <div className="flex gap-2">
                                      <dt className="font-medium text-foreground">Last updated</dt>
                                      <dd>{project.lastUpdatedAt}</dd>
                                    </div>
                                  )}
                                </dl>
                                {project.demoUrl && (
                                  <Link
                                    href={project.demoUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                                  >
                                    View live demo <span aria-hidden="true">&rarr;</span>
                                  </Link>
                                )}
                              </m.div>
                            )}
                          </AnimatePresence>
                        </CardContent>
                        <CardFooter>
                          <div className="flex flex-wrap items-center gap-4">
                            <button
                              type="button"
                              aria-expanded={expanded}
                              aria-controls={detailId}
                              onClick={() => setExpandedId(expanded ? null : project.id)}
                              className="inline-flex min-h-[44px] items-center gap-1 text-sm font-medium text-primary hover:underline"
                            >
                              {expanded ? "Hide details" : "Details"}
                              <span aria-hidden="true">{expanded ? "▲" : "▼"}</span>
                            </button>
                            {project.url && (
                              <Link
                                href={project.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-[44px] items-center gap-1 text-sm font-medium text-primary hover:underline"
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
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...springConfig, delay: 0.2 }}
                className="mt-8 flex justify-center"
              >
                <button
                  type="button"
                  disabled={!hasMore}
                  aria-expanded={!hasMore}
                  aria-controls="projects-grid"
                  onClick={() => setVisibleCount(visible.length)}
                  className="min-h-[44px] rounded-full border border-border bg-card px-5 py-2 text-sm font-medium text-foreground transition-all hover:border-primary/50 hover:bg-[#101218] disabled:cursor-default disabled:opacity-50 focus-visible-ring"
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
