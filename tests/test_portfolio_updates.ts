import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import * as fs from "fs";
import * as path from "path";

const PROJECT_ROOT = process.cwd();

function readSource(relPath: string): string {
  return fs.readFileSync(path.join(PROJECT_ROOT, relPath), "utf-8");
}
function readJson(relPath: string): unknown {
  return JSON.parse(readSource(relPath)) as unknown;
}

describe("Brand name is Karun", () => {
  it("header, footer, and metadata no longer use ARUN.AI/KARUN.AI branding", () => {
    for (const rel of [
      "src/components/layout/navbar.tsx",
      "src/components/layout/footer.tsx",
      "src/app/layout.tsx",
    ]) {
      const content = readSource(rel);
      assert.ok(!content.includes("ARUN.AI"), `${rel} must not contain ARUN.AI`);
      assert.ok(!content.includes("KARUN.AI"), `${rel} must not contain KARUN.AI`);
    }
    // Navbar brand removed per requirements; footer brand removed per requirements
    assert.ok(readSource("src/components/layout/footer.tsx").includes("&copy; 2026 Karun."));
  });

  it("footer copyright is © 2026 Karun. without Built with Next.js", () => {
    const footer = readSource("src/components/layout/footer.tsx");
    assert.ok(footer.includes("&copy; 2026 Karun."), "footer copyright updated");
    assert.ok(!footer.includes("Built with Next.js"), "Built with Next.js removed");
  });

  it("footer brand does not render as stray uppercase KARUN", () => {
    const footer = readSource("src/components/layout/footer.tsx");
    assert.ok(!footer.includes("uppercase"), "footer brand span must not be uppercase-transformed");
  });

  it("footer includes a safe LinkedIn link alongside GitHub, Email, and Phone", () => {
    const footer = readSource("src/components/layout/footer.tsx");
    assert.ok(footer.includes("contact?.linkedIn"), "footer reads contact.linkedIn");
    assert.ok(/LinkedIn\s*</.test(footer), "footer labels the LinkedIn link");
    assert.ok(footer.includes('target="_blank"'), "footer LinkedIn opens in a new tab");
    assert.ok(footer.includes('rel="noopener noreferrer"'), "footer LinkedIn is noopener");
    assert.ok(footer.includes("GitHub") && footer.includes("Email") && footer.includes("Phone"),
      "existing footer links preserved");
  });
});

describe("Hero presents the primary View Projects action", () => {
  const hero = () => readSource("src/components/sections/hero.tsx");

  it("hero shows the neon AI ENGINEER · PORTFOLIO label", () => {
    const content = hero();
    assert.ok(content.includes("AI ENGINEER · PORTFOLIO"), "hero kicker label present");
  });

  it("hero bio and at-a-glance counts come from published portfolio data", () => {
    const content = hero();
    assert.ok(content.includes("content/profile.json"), "hero bio sourced from profile.json");
    assert.ok(content.includes("Projects listed"), "project count stat rendered");
    assert.ok(content.includes("Certificates"), "certificate count stat rendered");
    assert.ok(content.includes("Skill areas"), "skill area count stat rendered");
  });

  it("hero links to Projects with a primary View Projects action", () => {
    const content = hero();
    assert.ok(content.includes("View Projects"), "hero primary CTA labeled View Projects");
    assert.ok(content.includes('href="#projects"'), "hero links to Projects");
  });

  it("hero shows an inline metadata strip with real skills instead of a heavy side card", () => {
    const content = hero();
    assert.ok(!content.includes("Portfolio at a glance"), "summary card removed per approved redesign");
    assert.ok(content.includes("content/skills.json"), "top stack sourced from skills.json");
  });

  it("Projects and Contact sections still exist on the home page", () => {
    const page = readSource("src/app/page.tsx");
    assert.ok(page.includes('id="projects"'));
    assert.ok(page.includes('id="contact"'));
  });

  it("Featured Projects section exists on the home page", () => {
    const page = readSource("src/app/page.tsx");
    assert.ok(page.includes("FeaturedProjects"), "Featured Projects section rendered");
    assert.ok(page.includes('id="featured-projects"'), "featured projects anchor present");
  });
});

describe("Certificates show three initially with expand/collapse", () => {
  const certificatesSource = () => readSource("src/components/sections/certificates.tsx");

  it("initial slice is 3 with a labeled View more toggle controlling the extra region", () => {
    const content = certificatesSource();
    assert.ok(content.includes("INITIAL_COUNT = 3"), "initial certificate count is 3");
    assert.ok(content.includes("slice(0, INITIAL_COUNT)"), "initial list limited to first 3");
    assert.ok(content.includes("slice(INITIAL_COUNT)"), "remaining list derived after the first 3");
    assert.ok(content.includes("View more"), "collapsed control labeled View more");
    assert.ok(content.includes("Show less"), "expanded control offers collapse via Show less");
    assert.ok(content.includes("aria-expanded={expanded}"), "toggle exposes expanded state");
    assert.ok(content.includes('aria-controls="certificates-more"'), "toggle controls the extra region");
    assert.ok(content.includes('id="certificates-more"'), "extra region has the controlled id");
    assert.ok(content.includes('type="button"'), "toggle is a semantic button");
  });

  it("expanded region uses the same certificate cards (no terminal treatment) with safe links", () => {
    const content = certificatesSource();
    assert.ok(!content.includes("font-mono"), "no terminal/mono styling in expanded list");
    assert.ok(!content.includes("~/certificates"), "no terminal prompt in expanded list");
    assert.ok(!content.includes("karun@portfolio"), "no shell prompt in expanded list");
    const cardUses = content.match(/<CertificateCard/g) ?? [];
    assert.strictEqual(cardUses.length, 2, "initial and expanded lists share CertificateCard");
    assert.ok(content.includes('target="_blank"'), "credential links open in a new tab");
    assert.ok(content.includes('rel="noopener noreferrer"'), "credential links are noopener");
  });

  it("published data has more than three certificates so expansion has content", () => {
    const data = readJson("src/content/certificates.json") as {
      certificates: Array<{ public?: boolean }>;
    };
    const totalCount = data.certificates.length;
    assert.ok(totalCount > 3, `expected >3 certificates, got ${totalCount}`);
  });
});

describe("LinkedIn contact", () => {
  it("profile.json carries the owner-supplied LinkedIn URL", () => {
    const profile = readJson("src/content/profile.json") as {
      contact: { linkedIn?: string | null };
    };
    assert.equal(
      profile.contact.linkedIn,
      "https://www.linkedin.com/in/karun-imiddisetty-664a54397?trk=contact-info",
    );
  });

  it("Contact renders LinkedIn from contact.linkedIn as a safe external link", () => {
    const contact = readSource("src/components/sections/contact.tsx");
    assert.ok(contact.includes("contact?.linkedIn"), "Contact reads contact.linkedIn");
    assert.ok(contact.includes('"LinkedIn"'), "LinkedIn labeled clearly");
    assert.ok(contact.includes("noopener noreferrer"), "external links use noopener noreferrer");
    assert.ok(contact.includes('target: "_blank"'), "external links open in a new tab");
  });

  it("Contact cards show icon and service name only (no visible addresses/URLs)", () => {
    const contact = readSource("src/components/sections/contact.tsx");
    assert.ok(!contact.includes("display:"), "no display-address field");
    assert.ok(!contact.includes("link.display"), "cards do not render address/URL text");
    for (const label of ['"Email"', '"Phone"', '"GitHub"', '"LinkedIn"']) {
      assert.ok(contact.includes(label), `contact card labeled ${label}`);
    }
    assert.ok(contact.includes("mail.google.com/mail/?view=cm"), "Email card uses Gmail compose");
    assert.ok(contact.includes("tel:"), "Phone card uses tel");
    assert.ok(contact.includes("ariaLabel"), "cards carry descriptive accessible names");
  });

  it("Contact no longer contains the Resume placeholder card", () => {
    const contact = readSource("src/components/sections/contact.tsx");
    assert.ok(!contact.includes("to be supplied"), "placeholder copy removed from Contact");
    assert.ok(!contact.includes("Download resume"), "no dead resume download in Contact");
  });

  it("Contact uses an editorial layout with divided link rows and action hints", () => {
    const contact = readSource("src/components/sections/contact.tsx");
    assert.ok(contact.includes("Let&apos;s connect"), "personable Contact heading");
    assert.ok(contact.includes("divide-y"), "link rows separated by dividers, not boxes");
    assert.ok(!contact.includes("Card"), "no card boxes in the editorial Contact layout");
    assert.ok(contact.includes("Send a message"), "Email row has an action hint");
    assert.ok(contact.includes("See my repositories"), "GitHub row has an action hint");
    assert.ok(contact.includes("Greater Hyderabad Area"), "grounded location line present");
    assert.ok(!contact.includes("📞"), "no emoji rendering phone glyph");
    assert.ok(contact.includes("☎"), "text telephone glyph used");
    assert.ok(contact.includes("rounded-full"), "uniform circular icon chips");
  });

  it("About and Skills are unboxed editorial blocks, not chrome cards", () => {
    assert.ok(
      !readSource("src/components/sections/about.tsx").includes("backdrop-chrome"),
      "About text sits directly on the page background"
    );
    assert.ok(
      !readSource("src/components/sections/skills.tsx").includes("backdrop-chrome"),
      "skill groups separated by hairlines, not boxed panels"
    );
  });
});

describe("Skills data", () => {
  const groups = () =>
    (readJson("src/content/skills.json") as {
      groups: Array<{ category: string; items: Array<{ name: string }> }>;
    }).groups;

  it("Languages keeps only Python and SQL", () => {
    const languages = groups().find((g) => g.category === "Languages");
    assert.deepEqual(languages?.items.map((i) => i.name), ["Python", "SQL"]);
  });

  it("Data Analysis group sits immediately after Languages with the requested skills", () => {
    const all = groups();
    const languagesIdx = all.findIndex((g) => g.category === "Languages");
    assert.ok(languagesIdx >= 0);
    assert.equal(all[languagesIdx + 1]?.category, "Data Analysis");
    assert.deepEqual(all[languagesIdx + 1]?.items.map((i) => i.name), [
      "Excel",
      "Power BI",
      "NumPy",
      "pandas",
      "Seaborn",
      "Matplotlib",
    ]);
  });
});

describe("Projects initial three with Load more", () => {
  const projectsSource = () => readSource("src/components/sections/projects.tsx");

  it("slices to three initially and offers an accessible Load more control", () => {
    const content = projectsSource();
    assert.ok(content.includes("INITIAL_VISIBLE_COUNT = 3"), "initial visible count is 3");
    assert.ok(content.includes("slice(0, visibleCount)"), "list sliced to visible count");
    assert.ok(content.includes("Load more"), "Load more control present");
    assert.ok(content.includes('aria-controls="projects-grid"'), "control references the grid region");
    assert.ok(content.includes("aria-expanded={!hasMore}"), "expanded state communicated");
    assert.ok(content.includes('id="projects-grid"'), "grid region has the controlled id");
  });

  it("resets the visible count when the selected category changes", () => {
    const content = projectsSource();
    assert.ok(
      content.includes("setVisibleCount(INITIAL_VISIBLE_COUNT)"),
      "category change resets visible count to three"
    );
  });

  it("hides/disables Load more when no additional projects remain for the category", () => {
    const content = projectsSource();
    assert.ok(content.includes("visible.length > INITIAL_VISIBLE_COUNT"), "control only when more exist");
    assert.ok(content.includes("disabled={!hasMore}"), "disabled when everything is shown");
  });
});

describe("Data Analysis project category", () => {
  it("published projects use Data Analysis, never the old Data Science category", () => {
    const data = readJson("src/content/projects.json") as {
      projects: Array<{ category?: string; url?: string }>;
    };
    const categories = data.projects.map((p) => p.category);
    assert.ok(!categories.includes("Data Science"), "old Data Science category gone from projects");
    const analysis = data.projects.filter((p) => p.category === "Data Analysis");
    assert.ok(analysis.length > 0, "data analysis projects present under Data Analysis");
    assert.ok(analysis.every((p) => p.url), "every Data Analysis project has a repository link");
  });
});

describe("Resume navigation and section", () => {
  it("navbar includes a Resume item targeting #resume", () => {
    const navbar = readSource("src/components/layout/navbar.tsx");
    assert.ok(navbar.includes('label: "Resume"'), "Resume nav label present");
    assert.ok(navbar.includes('href: "#resume"'), "Resume nav href present");
    assert.ok(navbar.includes('id: "resume"'), "Resume nav id present for scrollspy");
  });

  it("home page renders a resume section before Contact", () => {
    const page = readSource("src/app/page.tsx");
    assert.ok(page.includes('id="resume"'), "resume section anchor exists");
    assert.ok(
      page.indexOf('id="resume"') < page.indexOf('id="contact"'),
      "resume section precedes contact"
    );
  });

  it("Resume section shows an unavailable message when PDF is missing, and an Open Resume button when available", () => {
    const resume = readSource("src/components/sections/resume.tsx");
    // Unavailable state: clear message, no link to nonexistent file
    assert.ok(resume.includes("currently unavailable"), "shows unavailable message when PDF missing");
    assert.ok(!resume.includes("will be available here soon"), "old placeholder copy removed");
    // Available state: Open Resume button with proper attributes
    assert.ok(resume.includes("Open Resume"), "shows Open Resume button when PDF available");
    assert.ok(resume.includes('target="_blank"'), "button opens PDF in new tab");
    assert.ok(resume.includes('rel="noopener noreferrer"'), "button uses noopener noreferrer");
    assert.ok(resume.includes("focus-visible-ring"), "button has visible focus state for accessibility");
    // No iframe embed
    assert.ok(!resume.includes("<iframe"), "PDF viewer iframe removed entirely");
  });
});

describe("Navbar section links", () => {
  it("navbar displays section links: About, Skills, Projects, Certificates, Resume", () => {
    const navbar = readSource("src/components/layout/navbar.tsx");
    for (const label of ["About", "Skills", "Projects", "Certifications", "Resume"]) {
      assert.ok(navbar.includes(label), `navbar includes ${label} link`);
    }
  });

  it("navbar renders the Karun brand mark without .ai domain", () => {
    const navbar = readSource("src/components/layout/navbar.tsx");
    assert.ok(navbar.includes("Karun"), "navbar brand mark present");
    assert.ok(!navbar.includes(".ai"), "navbar brand domain removed");
  });

  it("contact action present in navbar", () => {
    const navbar = readSource("src/components/layout/navbar.tsx");
    assert.ok(navbar.includes("Contact"), "navbar includes Contact link");
  });
});

describe("Header has no separate Resume button", () => {
  const navbar = () => readSource("src/components/layout/navbar.tsx");

  it("navbar does not render a Resume button opening the PDF", () => {
    const content = navbar();
    assert.ok(!content.includes("Resume <span"), "header Resume button removed");
  });

  it("navbar keeps the Resume section link", () => {
    const content = navbar();
    assert.ok(content.includes('label: "Resume"'), "Resume nav label retained");
    assert.ok(content.includes('id: "resume"'), "Resume nav id retained");
  });
});

describe("Chatbot assistant Markdown rendering", () => {
  const chatbot = () => readSource("src/components/chatbot/Chatbot.tsx");

  it("assistant messages render through react-markdown without raw HTML", () => {
    const content = chatbot();
    assert.ok(content.includes('from "react-markdown"'), "uses react-markdown");
    assert.ok(content.includes("<ReactMarkdown"), "assistant content rendered as Markdown");
    assert.ok(!content.includes('from "rehype-raw"'), "raw HTML is never enabled (no rehype-raw import)");
    assert.ok(!content.includes("dangerouslySetInnerHTML"), "no dangerouslySetInnerHTML sink");
  });

  it("only assistant messages use Markdown; user text stays plain and links stay clickable/safe", () => {
    const content = chatbot();
    assert.ok(content.includes('msg.role === "assistant"'), "Markdown branch gated to assistant role");
    assert.ok(content.includes('target: "_blank"'), "markdown links open externally safely");
    assert.ok(content.includes("noopener noreferrer"), "markdown links carry noopener noreferrer");
  });

  it("react-markdown is a declared dependency", () => {
    const pkg = readJson("package.json") as { dependencies: Record<string, string> };
    assert.ok(pkg.dependencies["react-markdown"], "react-markdown in dependencies");
  });

  it("strips raw Source: URL lines from rendered answers while keeping source metadata", () => {
    const content = chatbot();
    assert.ok(content.includes("stripSourceLines"), "raw source lines stripped before render");
    assert.ok(content.includes("{stripSourceLines(msg.content)}"), "assistant text passes through stripSourceLines");
    assert.ok(/https\?:\\\/\\\//.test(content), "strip pattern targets http(s) source lines");
    assert.ok(content.includes("msg.sources"), "separate source metadata/chips preserved internally");
  });
});