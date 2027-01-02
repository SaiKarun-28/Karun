import { Hero } from "@/components/sections/hero";
import { FeaturedProjects } from "@/components/sections/featured-projects";
import { About } from "@/components/sections/about";
import { Skills } from "@/components/sections/skills";
import { Experience } from "@/components/sections/experience";
import { Projects } from "@/components/sections/projects";
import { Certificates } from "@/components/sections/certificates";
import { Resume } from "@/components/sections/resume";
import { Contact } from "@/components/sections/contact";

export const metadata = {
  title: "Karun — Data Science & AI Automation",
  description:
    "Professional portfolio of Karun — Data Science, Artificial Intelligence, and AI Automation.",
};

export default function Home() {
  return (
    <div className="flex flex-col flex-1">
      <section id="hero">
        <Hero />
      </section>
      <section id="featured-projects">
        <FeaturedProjects />
      </section>
      <section id="about">
        <About />
      </section>
      <section id="skills">
        <Skills />
      </section>
      <section id="experience">
        <Experience />
      </section>
      <section id="projects">
        <Projects />
      </section>
      <section id="certificates">
        <Certificates />
      </section>
      <section id="resume">
        <Resume />
      </section>
      <section id="contact">
        <Contact />
      </section>
    </div>
  );
}
