import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import * as fs from "fs";
import * as path from "path";

const PROJECT_ROOT = process.cwd();

function readSource(relPath: string): string {
  return fs.readFileSync(path.join(PROJECT_ROOT, relPath), "utf-8");
}

describe("Motion visibility regression", () => {
  it("layout wraps the app (including Chatbot) in MotionProvider", () => {
    const layout = readSource("src/app/layout.tsx");
    assert.ok(layout.includes("MotionProvider"), "layout must import MotionProvider");
    const providerIdx = layout.indexOf("<MotionProvider>");
    const chatbotIdx = layout.indexOf("<Chatbot />");
    const providerEndIdx = layout.indexOf("</MotionProvider>");
    assert.ok(providerIdx >= 0 && chatbotIdx > providerIdx && providerEndIdx > chatbotIdx,
      "Chatbot must render inside MotionProvider so its m.* panel gets features");
  });

  it("MotionProvider supplies LazyMotion with domAnimation and reduced-motion config", () => {
    const provider = readSource("src/components/motion-provider.tsx");
    assert.ok(provider.includes("LazyMotion"), "must use LazyMotion for m.* components");
    assert.ok(provider.includes("domAnimation"), "must load the domAnimation feature bundle");
    assert.ok(provider.includes('reducedMotion="user"'), "must respect prefers-reduced-motion via MotionConfig");
  });

  it("no-JS fallback keeps essential content visible", () => {
    const css = readSource("src/app/globals.css");
    assert.ok(css.includes("@media (scripting: none)"), "globals.css needs a scripting:none fallback");
    assert.ok(/scripting:\s*none\)\s*\{[^}]*opacity:\s*1\s*!important/.test(css),
      "scripting:none fallback must force opacity 1");
  });

  it("server-rendered hero/about content does not start at opacity 0", () => {
    for (const rel of ["src/components/sections/hero.tsx", "src/components/sections/about.tsx"]) {
      const content = readSource(rel);
      assert.ok(!/initial=\{\{\s*opacity:\s*0/.test(content),
        `${rel} must not hide server-rendered content behind initial opacity 0`);
    }
  });

  it("chatbot panel still animates to visible opacity inside AnimatePresence", () => {
    const chatbot = readSource("src/components/chatbot/Chatbot.tsx");
    assert.ok(chatbot.includes("AnimatePresence"), "chat panel exit animations preserved");
    assert.ok(/animate=\{[^}]*opacity:\s*1/.test(chatbot), "chat panel animate target must be opacity 1");
    assert.ok(chatbot.includes('aria-expanded={open}'), "toggle keeps aria-expanded wiring");
  });
});

describe("About content regression", () => {
  const about = () => readSource("src/components/sections/about.tsx");

  it("includes evidence-based background and project-kind copy", () => {
    const profile = JSON.parse(readSource("src/content/profile.json")) as { bio: string };
    const content = `${profile.bio} ${readSource("src/components/sections/about.tsx")}`.replace(/\s+/g, " ");
    for (const phrase of [
      "Greater Hyderabad Area",
      "data analyst, business intelligence, AI automation, and junior analytics",
      "analytics and reporting",
      "applied machine-learning and NLP",
      "AI agent and automation prototypes",
      "Python, SQL, Power BI, Excel, Pandas and NumPy",
      "LangChain and",
      "Groq",
      'href="#projects"',
    ]) {
      assert.ok(content.includes(phrase), `About copy should include evidence-based phrase: ${phrase}`);
    }
  });

  it("does not present unconfirmed credentials, metrics, or outcomes as facts", () => {
    const content = about();
    for (const forbidden of [/CGPA/i, /Malla Reddy/i, /B\.Tech/i, /bachelor/i, /2\.30M/, /proficiency/i, /\b\d+(\.\d+)?%\s+(accuracy|improvement)/i]) {
      assert.ok(!forbidden.test(content), `About copy must not contain unverified claim matching ${forbidden}`);
    }
  });
});

describe("AI & Automation standalone section removal", () => {
  it("home page no longer renders the standalone section", () => {
    const page = readSource("src/app/page.tsx");
    assert.ok(!page.includes("AIAutomation"), "page.tsx must not import/render AIAutomation");
    assert.ok(!page.includes('id="ai-automation"'), "page.tsx must not contain the ai-automation section anchor");
  });

  it("navigation no longer links to the removed section", () => {
    const navbar = readSource("src/components/layout/navbar.tsx");
    assert.ok(!navbar.includes("ai-automation"), "navbar must not link to #ai-automation");
    assert.ok(!navbar.includes("AI & Automation"), "navbar must not show an AI & Automation link");
  });

  it("route and component files are removed (no orphaned destination)", () => {
    assert.ok(!fs.existsSync(path.join(PROJECT_ROOT, "src/app/ai-automation/page.tsx")),
      "/ai-automation route should be removed, not left orphaned");
    assert.ok(!fs.existsSync(path.join(PROJECT_ROOT, "src/components/sections/ai-automation.tsx")),
      "standalone AIAutomation component should be removed");
  });

  it("the three AI/automation projects remain in Projects data with repo links", () => {
    const projects = readSource("src/content/projects.json");
    for (const repo of ["Research_Agent", "Tech-news-summarizer", "SWYNEX-Smart-Task-Parser"]) {
      assert.ok(projects.includes(repo), `projects.json should keep the ${repo} record`);
    }
    assert.ok(projects.includes("https://github.com/SaiKarun-28/Research_Agent"), "Research_Agent repo link preserved");
    assert.ok(projects.includes("https://github.com/SaiKarun-28/Tech-news-summarizer"), "Tech-news-summarizer repo link preserved");
    assert.ok(projects.includes("https://github.com/SaiKarun-28/SWYNEX-Smart-Task-Parser"), "SWYNEX repo link preserved");
  });

  it("AI & Automation skills group remains in Skills data", () => {
    const skills = readSource("src/content/skills.json");
    assert.ok(skills.includes('"category": "AI & Automation"'), "skills.json AI & Automation group preserved");
  });
});
