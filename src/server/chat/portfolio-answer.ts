import profile from "@/content/profile.json";
import skills from "@/content/skills.json";
import projects from "@/content/projects.json";
import type { ScoredChunk } from "@/server/retrieval";

// Return only published facts when the language models cannot answer.
export function portfolioAnswer(message: string, chunks: ScoredChunk[]) {
  const verified = chunks.filter((chunk) => chunk.verification_status === "source_verified");
  const general = message.toLowerCase();
  if (!verified.length) return null;

  if (/\b(technical focus|skills|technologies|tech stack)\b/i.test(general)) {
    const groups = skills.groups.map((group) =>
      `${group.category}: ${group.items.map((item) => item.name).join(", ")}`
    );
    return { answer: `Karun's technical skills include:\n\n${groups.join("\n\n")}`, sources: [{ title: "Skills", url: "/#skills" }] };
  }
  if (/\b(how can i contact|contact karun|email karun|phone number)\b/i.test(general)) {
    return { answer: `You can contact Karun at ${profile.contact.email}.`, sources: [{ title: "Contact", url: "/#contact" }] };
  }
  const projectChunks = verified.filter((chunk) => chunk.sourceType === "project");
  if (projectChunks.length) {
    const names = new Set(projectChunks.map((chunk) => chunk.entity));
    const matches = projects.projects.filter((project) => project.published && !project.archived && names.has(project.name));
    if (matches.length) {
      return {
        answer: matches.slice(0, 3).map((project) => `**${project.name}** — ${project.description}`).join("\n\n"),
        sources: matches.slice(0, 3).map((project) => ({ title: project.name, url: project.url })),
      };
    }
  }
  const first = verified[0];
  return {
    answer: first.content.split(" README summary:")[0].slice(0, 1500),
    sources: first.source_urls.map((url) => ({ title: first.entity || first.sourceTitle, url })),
  };
}
