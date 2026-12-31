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
    <section className="px-4 pt-16 pb-12 sm:px-6 sm:pt-24 sm:pb-16">
      <div className="section-shell flex flex-col items-center text-center">
        <p className="text-[12px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
          AI ENGINEER · PORTFOLIO
        </p>

        <h1 className="mt-4 max-w-3xl text-[clamp(2.5rem,5.6vw,4.25rem)] font-semibold tracking-[-0.035em] leading-[1.06] text-foreground">
          Turning data into insights.
          <br className="hidden sm:block" />{" "}
          Turning ideas into intelligent automation.
        </h1>

        <p className="mt-5 max-w-xl text-[17px] leading-[1.55] text-muted-foreground sm:text-[19px]">
          {profile.bio}
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-5">
          <Link
            href="#projects"
            onClick={(event) => {
              event.preventDefault();
              document.getElementById("projects")?.scrollIntoView({ behavior: "smooth", block: "start" });
              window.history.replaceState(null, "", "/#projects");
            }}
            className="inline-flex min-h-[44px] items-center rounded-full bg-primary px-6 py-2.5 text-[15px] font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible-ring"
          >
            View Projects
          </Link>

          {resumePath ? (
            <a
              href={resumePath}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1 rounded-full text-[15px] font-medium text-primary transition-opacity hover:opacity-80 focus-visible-ring"
            >
              Open Resume <span aria-hidden="true">→</span>
            </a>
          ) : (
            <a
              href="#about"
              className="inline-flex min-h-[44px] items-center gap-1 rounded-full text-[15px] font-medium text-primary transition-opacity hover:opacity-80 focus-visible-ring"
            >
              Explore Work <span aria-hidden="true">→</span>
            </a>
          )}
        </div>

        <div className="mt-14 w-full max-w-2xl border-t border-black/[0.08] pt-6">
          <div className="flex flex-col items-center gap-2 text-[13px] text-muted-foreground">
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
              <span>
                <strong className="font-semibold text-foreground">{projectCount}</strong> Projects listed
              </span>
              <span className="text-black/20" aria-hidden="true">·</span>
              <span>
                <strong className="font-semibold text-foreground">{skillAreaCount}</strong> Skill areas
              </span>
              <span className="text-black/20" aria-hidden="true">·</span>
              <span>
                <strong className="font-semibold text-foreground">{certificateCount}</strong> Certificates
              </span>
            </div>
            {topStack.length > 0 && (
              <p className="text-[12px] text-muted-foreground/85">
                {topStack.join(" · ")}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
