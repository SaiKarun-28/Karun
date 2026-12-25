"use client";

import Link from "next/link";
import profile from "@/content/profile.json";
import skills from "@/content/skills.json";
import projects from "@/content/projects.json";
import certificates from "@/content/certificates.json";

const projectCount = projects.projects.filter((item) => item.published !== false && !item.archived).length;
const skillAreaCount = skills.groups.length;
const certificateCount = certificates.certificates.length;

const skillItems = skills.groups.flatMap((group) => group.items);
const rankedSkills = [...skillItems].sort(
  (a, b) =>
    (b.evidence?.length ?? 0) - (a.evidence?.length ?? 0) ||
    (a.name < b.name ? -1 : a.name > b.name ? 1 : 0),
);
const skillChips = rankedSkills.slice(0, 10);

const metrics = [
  { value: projectCount, label: "Projects listed" },
  { value: skillAreaCount, label: "Skill areas" },
  { value: certificateCount, label: "Certificates" },
];

export function Hero() {
  return (
    <section id="hero" className="px-4 pt-16 pb-10 sm:pt-20 sm:pb-14 lg:pt-24 lg:pb-16">
      <div className="section-shell">
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-12 items-start">
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-border/60 bg-[#0A0C12]/60 text-[.7rem] font-mono font-semibold text-primary tracking-wider uppercase">
              AI ENGINEER · PORTFOLIO
            </p>
            <h1 className="mt-4 max-w-[46ch] text-[clamp(2.75rem,7vw,4.75rem)] font-bold tracking-[-.025em] leading-[1.06] text-foreground">
              Turning data into{" "}
              <span className="text-primary">insights.</span>{" "}
              <br className="hidden sm:block" />
              turning ideas into{" "}
              <span className="text-primary">intelligent automation.</span>
            </h1>
            <p className="mt-7 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
              {profile.bio}
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link
                href="#projects"
                onClick={(event) => {
                  event.preventDefault();
                  document.getElementById("projects")?.scrollIntoView({ behavior: "smooth", block: "start" });
                  window.history.replaceState(null, "", "/#projects");
                }}
                className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible-ring"
              >
                View Projects <span aria-hidden="true">→</span>
              </Link>
              <a
                href="#about"
                className="ml-2 flex items-center gap-1 rounded-lg border border-border/60 bg-[#0A0C12]/60 px-5 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary focus-visible-ring"
              >
                Scroll <span aria-hidden="true">↓</span>
              </a>
            </div>
          </div>

          <aside className="relative mx-auto w-full max-w-xs lg:ml-auto lg:mr-0">
            <div className="material-medium rounded-2xl p-6 sm:p-8 glow-teal hover-glow-teal relative overflow-hidden">
              <span className="absolute top-3 left-3 h-1 w-8 bg-primary rounded-full" aria-hidden="true" />
              <div className="relative z-10">
                <p className="section-kicker mb-4">Portfolio at a glance</p>
                <div className="grid grid-cols-3 gap-3 mb-6">
                  {metrics.map((metric) => (
                    <div key={metric.label} className="pt-1">
                      <p className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{metric.value}</p>
                      <p className="text-[.7rem] font-mono text-muted-foreground uppercase tracking-wider">{metric.label}</p>
                    </div>
                  ))}
                </div>
                <div className="mb-6">
                  <p className="section-kicker mb-3">Skills</p>
                  <div className="flex flex-wrap gap-2">
                    {skillChips.map((item) => (
                      <span
                        key={item.name}
                        className="rounded-md border border-border/60 bg-[#0A0C12]/60 px-2.5 py-1 text-xs font-mono text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
                      >
                        {item.name}
                      </span>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new Event("karun:open-chat"))}
                  className="flex w-full items-center gap-3 rounded-xl border border-border bg-[#0A0C12] px-4 py-3.5 text-left transition-colors hover:bg-[#101218] hover:border-primary/50 focus-visible-ring"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border/60 bg-[#101218] text-[.85rem] font-mono text-foreground">K.</span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">Ask the portfolio assistant</p>
                    <p className="truncate text-xs text-muted-foreground">
                      Questions about projects, skills, and certificates.
                    </p>
                  </div>
                  <span className="ml-auto text-muted-foreground" aria-hidden="true">
                    →
                  </span>
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
