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
const topStack = rankedSkills.slice(0, 5).map((item) => item.name);

const resumePath = profile.resume?.available ? profile.resume.filePath : null;

export function Hero() {
  return (
    <section className="relative px-4 pt-12 pb-10 sm:px-6 sm:pt-16 sm:pb-12 lg:pt-20 lg:pb-14">
      <div className="section-shell flex flex-col items-center text-center">
        <p className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-[#0A0C12]/70 px-3.5 py-1.5 font-mono text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-primary backdrop-blur-sm">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
          AI ENGINEER · PORTFOLIO
        </p>

        <h1 className="mt-6 max-w-4xl text-[clamp(2.35rem,5.4vw,4.15rem)] font-bold tracking-[-0.03em] leading-[1.07] text-foreground">
          Turning data into <span className="text-primary">insights.</span>
          <br className="hidden sm:block" />{" "}
          Turning ideas into <span className="text-primary">intelligent automation.</span>
        </h1>

        <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
          {profile.bio}
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="#projects"
            onClick={(event) => {
              event.preventDefault();
              document.getElementById("projects")?.scrollIntoView({ behavior: "smooth", block: "start" });
              window.history.replaceState(null, "", "/#projects");
            }}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground shadow-[0_0_24px_-6px_rgba(20,184,166,0.5)] transition-all hover:bg-primary/90 hover:shadow-[0_0_28px_-4px_rgba(20,184,166,0.65)] focus-visible-ring"
          >
            View Projects <span aria-hidden="true">→</span>
          </Link>

          {resumePath ? (
            <a
              href={resumePath}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-border/80 bg-[#0E1118]/75 px-6 py-2.5 text-sm font-medium text-foreground backdrop-blur-sm transition-colors hover:border-primary/45 hover:text-primary focus-visible-ring"
            >
              Open Resume
            </a>
          ) : (
            <a
              href="#about"
              className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-border/80 bg-[#0E1118]/75 px-6 py-2.5 text-sm font-medium text-foreground backdrop-blur-sm transition-colors hover:border-primary/45 hover:text-primary focus-visible-ring"
            >
              Explore Work <span aria-hidden="true">↓</span>
            </a>
          )}
        </div>

        <div className="mt-9 w-full max-w-4xl border-t border-border/50 pt-5">
          <div className="flex flex-col items-center gap-2 font-mono text-[0.72rem] uppercase tracking-[0.12em] text-muted-foreground">
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
              <span>
                <strong className="font-semibold text-foreground">{projectCount}</strong> Projects listed
              </span>
              <span className="text-border-soft" aria-hidden="true">·</span>
              <span>
                <strong className="font-semibold text-foreground">{skillAreaCount}</strong> Skill areas
              </span>
              <span className="text-border-soft" aria-hidden="true">·</span>
              <span>
                <strong className="font-semibold text-foreground">{certificateCount}</strong> Certificates
              </span>
            </div>
            {topStack.length > 0 && (
              <p className="text-[0.68rem] tracking-[0.1em] text-muted-foreground/75">
                {topStack.join(" · ")}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
