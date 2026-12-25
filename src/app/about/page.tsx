import { About } from "@/components/sections/about";
import { Skills } from "@/components/sections/skills";

export const metadata = {
  title: "About",
  description: "About Karun — Data Science & AI Automation portfolio.",
};

export default function AboutPage() {
  return (
    <div className="flex flex-col flex-1">
      <About />
      <Skills />
    </div>
  );
}

