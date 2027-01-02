"use client";

import Link from "next/link";
import { HeroDataArt } from "@/components/ui/hero-data-art";
import profile from "@/content/profile.json";
import skills from "@/content/skills.json";
import projects from "@/content/projects.json";
import certificates from "@/content/certificates.json";

const projectCount = projects.projects.filter(
  (item) => item.published !== false && !item.archived,
).length;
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
    <section className="relative overflow-x-clip px-4 pt-12 pb-14 sm:px-6 sm:pt-16 sm:pb-20 lg:pt-20 lg:pb-24">
      <div className="section-shell">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[1.12fr_auto_0.88fr] lg:gap-10">
          {/* Left editorial column */}
          <div className="flex flex-col items-start text-left">
            <div className="mb-5 inline-flex items-center gap-2.5">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#F4511E]"
                aria-hidden="true"
              />
              <span className="text-[13px] font-medium tracking-[0.02em] text-foreground">
                Data Science &amp; AI Automations
              </span>
              <span className="hidden text-border sm:inline" aria-hidden="true">
                /
              </span>
              <span className="hidden text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground sm:inline">
                AI ENGINEER · PORTFOLIO
              </span>
            </div>

            <h1 className="font-heading text-[clamp(4.2rem,10.5vw,7.4rem)] font-bold leading-[0.9] tracking-[-0.04em] text-foreground">
              {profile.name}
            </h1>

            <p className="mt-5 font-heading text-[clamp(2rem,4.4vw,3.45rem)] font-normal leading-[1.06] tracking-[-0.025em] text-foreground">
              Turning Data
              <br />
              into{" "}
              <em className="font-semibold italic text-[#F4511E]">
                Intelligent
              </em>
              <br />
              <em className="font-normal italic">Solutions</em>
              <span className="text-[#F4511E]">.</span>
            </p>

            <p className="mt-6 max-w-md text-[16px] leading-[1.65] text-muted-foreground sm:text-[17px]">
              {profile.bio} Building applied machine-learning tools, analytical
              dashboards, and AI automation workflows.
            </p>

            <p className="mt-4 inline-flex items-center gap-1.5 text-[14px] text-muted-foreground">
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="text-foreground/70"
              >
                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              Hyderabad, India
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                href="#projects"
                onClick={(event) => {
                  event.preventDefault();
                  document
                    .getElementById("projects")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" });
                  window.history.replaceState(null, "", "/#projects");
                }}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#F4511E] px-6 py-2.5 text-[14.5px] font-semibold text-white transition-colors hover:bg-[#D94314] focus-visible-ring"
              >
                View Projects <span aria-hidden="true">&darr;</span>
              </Link>

              {resumePath ? (
                <a
                  href={resumePath}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-foreground/30 bg-transparent px-6 py-2.5 text-[14.5px] font-medium text-foreground transition-colors hover:border-foreground hover:bg-secondary focus-visible-ring"
                >
                  View Resume <span aria-hidden="true">&darr;</span>
                </a>
              ) : (
                <a
                  href="#about"
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-foreground/30 bg-transparent px-6 py-2.5 text-[14.5px] font-medium text-foreground transition-colors hover:border-foreground hover:bg-secondary focus-visible-ring"
                >
                  Explore Work <span aria-hidden="true">&rarr;</span>
                </a>
              )}
            </div>
          </div>

          {/* Vertical editorial divider rule (desktop) */}
          <div
            className="hidden h-[360px] w-px bg-border lg:block"
            aria-hidden="true"
          />

          {/* Right abstract data-art graphic */}
          <div className="flex w-full items-center justify-center lg:justify-end">
            <HeroDataArt />
          </div>
        </div>

        {/* Minimal inline editorial metadata strip */}
        <div className="mt-12 border-t border-border pt-5 sm:mt-16">
          <div className="flex flex-col gap-3 text-[13px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
              <span>
                <strong className="font-semibold text-foreground">{projectCount}</strong>{" "}
                Projects listed
              </span>
              <span className="text-border" aria-hidden="true">
                /
              </span>
              <span>
                <strong className="font-semibold text-foreground">{skillAreaCount}</strong>{" "}
                Skill areas
              </span>
              <span className="text-border" aria-hidden="true">
                /
              </span>
              <span>
                <strong className="font-semibold text-foreground">{certificateCount}</strong>{" "}
                Certificates
              </span>
            </div>
            {topStack.length > 0 && (
              <p className="text-[12.5px] font-medium text-muted-foreground">
                {topStack.join("  ·  ")}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
