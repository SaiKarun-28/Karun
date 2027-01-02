"use client";

import profile from "@/content/profile.json";

export function About() {
  const focusAreas = (profile as { focusAreas: string[] }).focusAreas;

  return (
    <section className="scroll-mt-24 border-t border-border px-4 py-16 sm:px-6 sm:py-24">
      <div className="section-shell">
        <div className="section-accent mb-10">
          <span className="section-kicker shrink-0 text-[#C83C12]">02 / Profile</span>
          <h2 className="shrink-0 font-heading text-[clamp(1.9rem,3.4vw,2.6rem)] font-bold tracking-[-0.025em] text-foreground">
            About
          </h2>
          <span className="rule" aria-hidden="true" />
        </div>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.25fr_0.75fr] lg:gap-16">
          <div className="space-y-6">
            <p className="font-heading text-[clamp(1.25rem,2.1vw,1.6rem)] font-normal leading-[1.45] text-foreground">
              I&apos;m Karun, an entry-level data analytics and AI automation candidate based in the Greater Hyderabad Area. I&apos;m looking to start my career across data analytics and AI automation &mdash; roles like data analyst, business intelligence, AI automation, and junior analytics. What I enjoy most is the path a piece of work takes: collecting and cleaning data, finding the pattern in it, and then either presenting it clearly or automating the repetitive steps around it.
            </p>

            <p className="text-[16px] leading-[1.7] text-muted-foreground">
              The projects here reflect that path in different ways &mdash; analytics and reporting work like dashboards and spreadsheet or SQL analysis; applied machine-learning and NLP like exploratory notebooks, sentiment and feedback analysis, and small Streamlit apps; and AI agent and automation prototypes like research, summarisation, and task-parsing utilities, plus retrieval-augmented workflows. The tools I keep coming back to are Python, SQL, Power BI, Excel, Pandas and NumPy, and LLM APIs such as LangChain and Groq.{" "}
              <a
                href="#projects"
                className="font-semibold text-[#C83C12] underline decoration-[#F4511E]/60 underline-offset-4 transition-colors hover:decoration-[#F4511E] focus-visible-ring rounded-sm"
              >
                See the projects
              </a>
              .
            </p>
          </div>

          <aside className="border-t border-border pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10">
            <p className="section-kicker mb-5">Core Focus Areas</p>
            <ul className="divide-y divide-border">
              {focusAreas.map((area, index) => (
                <li
                  key={area}
                  className="flex items-center justify-between gap-4 py-3 text-[14px] font-medium text-foreground"
                >
                  <span>{area}</span>
                  <span className="text-[11px] font-mono text-muted-foreground">
                    0{index + 1}
                  </span>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </div>
    </section>
  );
}
