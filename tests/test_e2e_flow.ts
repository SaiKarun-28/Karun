import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import * as fs from "fs";
import * as path from "path";

import {
  retrieve,
  retrieveChunks,
  buildSystemPrompt,
  getKnowledgeBaseStats,
} from "@/server/retrieval/index";

const PROJECTS_FILE = path.join(process.cwd(), "src", "content", "projects.json");
const CERTIFICATES_FILE = path.join(process.cwd(), "src", "content", "certificates.json");
const KNOWLEDGE_FILE = path.join(process.cwd(), "knowledge", "index.json");

interface PublishedProject {
  id: string;
  name: string;
  url: string;
  published?: boolean;
  archived?: boolean;
}

function readJson<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, "utf-8")) as T;
}

describe("sync -> site -> RAG integration (published files are the single source)", () => {
  it("published projects file feeds the site data shape", () => {
    const data = readJson<{ projects: PublishedProject[] }>(PROJECTS_FILE);
    assert.ok(Array.isArray(data.projects), "projects should be an array");
    assert.ok(data.projects.length > 0);
    for (const project of data.projects) {
      assert.ok(project.id, "project needs stable id");
      assert.ok(project.url.startsWith("https://github.com/"), `project ${project.id} url`);
    }
  });

  it("knowledge index exists and its project chunks map to published project URLs", () => {
    assert.ok(fs.existsSync(KNOWLEDGE_FILE), "knowledge/index.json should exist after ingest");
    const published = readJson<{ projects: PublishedProject[] }>(PROJECTS_FILE).projects;
    const publishedUrls = new Set(published.map((p) => p.url));
    const knowledge = readJson<{
      knowledge: Array<{
        sourceType: string;
        chunks: Array<{ source_urls: string[] }>;
      }>;
    }>(KNOWLEDGE_FILE).knowledge;
    const projectChunks = knowledge
      .filter((i) => i.sourceType === "project")
      .flatMap((i) => i.chunks);
    assert.ok(projectChunks.length > 0, "knowledge should contain project chunks");
    for (const chunk of projectChunks) {
      assert.strictEqual(chunk.source_urls.length, 1, "project chunk should carry exactly its own URL");
      assert.ok(
        publishedUrls.has(chunk.source_urls[0]),
        `chunk URL ${chunk.source_urls[0]} must exist in published projects (deleted repos must disappear)`
      );
    }
  });

  it("chatbot retrieval returns the published project with its actual URL", () => {
    const published = readJson<{ projects: PublishedProject[] }>(PROJECTS_FILE).projects;
    const target = published.find((p) => p.published !== false && !p.archived);
    assert.ok(target, "at least one published project");
    const { chunks } = retrieveChunks(target!.name);
    assert.ok(chunks.length > 0, "published project should be retrievable");
    assert.ok(
      chunks.some((c) => c.source_urls.includes(target!.url)),
      "retrieved chunk should cite the published project URL"
    );
    const prompt = buildSystemPrompt(chunks);
    assert.ok(prompt.includes(target!.name), "system prompt should include project evidence");
  });

  it("certificate questions retrieve certificate chunks from published records", () => {
    const certificates = readJson<{ certificates: Array<{ id: string; title: string; public?: boolean }> }>(
      CERTIFICATES_FILE
    ).certificates;
    const publicCert = certificates.find((c) => c.public === true);
    assert.ok(publicCert, "published certificates file should contain public certs");
    const results = retrieve("Google Cloud Skill Badge Gemini");
    assert.ok(results.length > 0, "should retrieve certificate info");
    assert.ok(
      results.some((r) => r.sourceType === "certificate"),
      "should find a certificate-type result"
    );
  });

  it("knowledge base includes milestones (internships + education) with caveats", () => {
    const results = retrieve("MSME internship data analyst", { excludeUnconfirmed: false });
    assert.ok(results.length > 0, "should retrieve internship info");
    assert.ok(
      results.some((r) => r.sourceType === "milestone"),
      "should include milestone-type results"
    );
    const { hasUnconfirmed } = retrieveChunks("MSME internship", { excludeUnconfirmed: false });
    assert.strictEqual(hasUnconfirmed, true, "MSME milestone requires owner confirmation");
  });

  it("stats reflect the ingested/published knowledge base", () => {
    const stats = getKnowledgeBaseStats();
    assert.ok(stats.totalItems > 0);
    assert.ok(stats.byTopic["project"] > 0, "project chunks present");
    assert.ok(stats.byTopic["credential"] > 0, "certificate chunks present");
  });
});
