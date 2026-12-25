"use client";

import profile from "@/content/profile.json";

export function About() {
  const focusAreas = (profile as { focusAreas: string[] }).focusAreas;

  return (
    <section className="scroll-mt-24 border-t border-border/40 px-4 py-20 sm:px-6 sm:py-28">
      <div className="section-shell max-w-5xl">
        <div className="section-accent mb-10">
          <h2 className="font-heading text-3xl font-bold tracking-[var(--tracking-display)] leading-[var(--leading-display)] text-foreground sm:text-4xl">
            About
          </h2>
          <span className="rule" aria-hidden="true" />
        </div>

        <div className="max-w-4xl space-y-7">
          <p className="text-lg leading-relaxed text-foreground">
            I&apos;m Karun, an entry-level data analytics and AI automation candidate based in the Greater Hyderabad Area. I&apos;m looking to start my career across data analytics and AI automation &mdash; roles like data analyst, business intelligence, AI automation, and junior analytics. What I enjoy most is the path a piece of work takes: collecting and cleaning data, finding the pattern in it, and then either presenting it clearly or automating the repetitive steps around it.
          </p>

          <p className="text-base leading-relaxed text-muted-foreground">
            The projects here reflect that path in different ways &mdash; analytics and reporting work like dashboards and spreadsheet or SQL analysis; applied machine-learning and NLP like exploratory notebooks, sentiment and feedback analysis, and small Streamlit apps; and AI agent and automation prototypes like research, summarisation, and task-parsing utilities, plus retrieval-augmented workflows. The tools I keep coming back to are Python, SQL, Power BI, Excel, Pandas and NumPy, and LLM APIs such as LangChain and Groq.{" "}
            <a
              href="#projects"
              className="text-primary underline underline-offset-4 hover:text-accent"
            >
              See the projects
            </a>
            .
          </p>

          <div className="mt-2 flex flex-wrap gap-3">
            {focusAreas.map((area) => (
              <span
                key={area}
                className="rounded-md border border-border/60 bg-[#0A0C12]/50 px-3 py-1.5 text-xs font-mono font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
              >
                {area}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
