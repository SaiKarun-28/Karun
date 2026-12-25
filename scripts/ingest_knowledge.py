"""Ingest published portfolio content into knowledge/index.json.

Single source of truth: the published records under src/content/
(profile, skills, projects, certificates, milestones) — the same files
the website renders. Ingestion runs only after a successful validated
sync (see .github/workflows/scheduled-sync.yml) and atomically replaces
knowledge/index.json, the file the retrieval service reads. Repositories
removed from the published records therefore disappear from chatbot
content on the next successful ingest.

Each chunk carries only its own record's source IDs and URLs.
Output is deterministic (no wall-clock fields) so unchanged content
produces no diff.
"""

import hashlib
import json
import os
import sys
from typing import Any

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONTENT_DIR = os.environ.get("CONTENT_DIR", os.path.join(ROOT_DIR, "src", "content"))
OUTPUT_FILE = os.environ.get(
    "KNOWLEDGE_OUTPUT_FILE", os.path.join(ROOT_DIR, "knowledge", "index.json")
)


def log(message: str) -> None:
    print(f"[ingest_knowledge] {message}", flush=True)


def compute_content_hash(content: str) -> str:
    return hashlib.sha256(content.encode("utf-8")).hexdigest()[:16]


def load_json(path: str) -> Any:
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def slugify(text: str) -> str:
    return "".join(c if c.isalnum() else "-" for c in text.lower()).strip("-")


def make_chunk(
    *,
    content: str,
    document_id: str,
    section_id: str,
    topic: str,
    verification_status: str,
    sensitivity: str,
    entity: str,
    source_ids: list[str],
    source_urls: list[str],
    observed_at: str,
) -> dict[str, Any]:
    return {
        "content": content,
        "document_id": document_id,
        "section_id": section_id,
        "topic": topic,
        "verification_status": verification_status,
        "sensitivity": sensitivity,
        "entity": entity,
        "content_hash": compute_content_hash(content),
        "observed_at": observed_at,
        "source_ids": source_ids,
        "source_urls": source_urls,
    }


def make_item(
    *,
    document_id: str,
    source_type: str,
    source_title: str,
    source_urls: list[str],
    updated_at: str,
    visibility: str,
    chunks: list[dict[str, Any]],
) -> dict[str, Any]:
    content = "\n".join(c["content"] for c in chunks)
    return {
        "documentId": document_id,
        "sourceType": source_type,
        "sourceTitle": source_title,
        "sourceUrl": source_urls[0] if source_urls else "",
        "sourceUrls": source_urls,
        "updatedAt": updated_at,
        "visibility": visibility,
        "content": content,
        "contentHash": compute_content_hash(content),
        "chunks": chunks,
    }


def build_knowledge_items(content_dir: str) -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = []

    profile = load_json(os.path.join(content_dir, "profile.json"))
    github_url = profile.get("github", {}).get("url", "")
    contact = profile.get("contact", {})
    identity_content = (
        f"The portfolio owner's name is {profile.get('name', '')}. "
        f"{profile.get('name', '')} — {profile.get('positioning', '')}. "
        f"{profile.get('bio', '')} Focus areas: {', '.join(profile.get('focusAreas', []))}."
    )
    contact_parts = [p for p in [contact.get("email"), contact.get("mobile"), github_url] if p]
    contact_content = f"Contact Karun: {', '.join(contact_parts)}."
    items.append(
        make_item(
            document_id="profile",
            source_type="profile",
            source_title="Owner Profile",
            source_urls=[github_url] if github_url else [],
            updated_at="",
            visibility="public",
            chunks=[
                make_chunk(
                    content=identity_content,
                    document_id="profile",
                    section_id="identity",
                    topic="profile",
                    verification_status="source_verified",
                    sensitivity="public_profile",
                    entity=profile.get("name", "Karun"),
                    source_ids=["profile"],
                    source_urls=[github_url] if github_url else [],
                    observed_at="",
                ),
                make_chunk(
                    content=contact_content,
                    document_id="profile",
                    section_id="contact",
                    topic="contact",
                    verification_status="source_verified",
                    sensitivity="public_contact",
                    entity="Contact",
                    source_ids=["profile"],
                    source_urls=[github_url] if github_url else [],
                    observed_at="",
                ),
            ],
        )
    )

    projects = load_json(os.path.join(content_dir, "projects.json")).get("projects", [])
    projects_by_repo = {p.get("repository", ""): p for p in projects}

    skills = load_json(os.path.join(content_dir, "skills.json")).get("groups", [])
    for group in skills:
        for skill in group.get("items", []):
            evidence_repos = skill.get("evidence", []) or []
            evidence_urls = [
                projects_by_repo[repo]["url"]
                for repo in evidence_repos
                if repo in projects_by_repo and projects_by_repo[repo].get("url")
            ]
            content = f"{skill.get('name', '')} — {group.get('category', '')}."
            if evidence_repos:
                content += f" Evidence: {', '.join(evidence_repos)}."
            items.append(
                make_item(
                    document_id=f"skill-{slugify(skill.get('name', 'skill'))}",
                    source_type="skill",
                    source_title=skill.get("name", ""),
                    source_urls=evidence_urls,
                    updated_at="",
                    visibility="public",
                    chunks=[
                        make_chunk(
                            content=content,
                            document_id="skills",
                            section_id=group.get("category", ""),
                            topic="skills",
                            verification_status="source_verified",
                            sensitivity="public_profile",
                            entity=skill.get("name", ""),
                            source_ids=[f"skill-{slugify(skill.get('name', 'skill'))}"],
                            source_urls=evidence_urls,
                            observed_at="",
                        )
                    ],
                )
            )

    for project in projects:
        is_public = project.get("published") is True and not project.get("archived")
        topics = project.get("topics", []) or []
        content = (
            f"{project.get('name', '')}: {project.get('description', '')} "
            f"Category: {project.get('category', '')}. "
            f"Primary language: {project.get('primaryLanguage', '')}. "
            f"Topics: {', '.join(topics)}."
        )
        if project.get("readmeSummary"):
            content += f" README summary: {project['readmeSummary']}"
        url = project.get("url", "")
        items.append(
            make_item(
                document_id=f"project-{project.get('id', slugify(project.get('name', 'project')))}",
                source_type="project",
                source_title=project.get("name", ""),
                source_urls=[url] if url else [],
                updated_at=project.get("lastUpdatedAt", "") or "",
                visibility="public" if is_public else "private",
                chunks=[
                    make_chunk(
                        content=content,
                        document_id="projects",
                        section_id=f"projects/{project.get('repository', '')}",
                        topic="project",
                        verification_status="source_verified" if is_public else "not_verified",
                        sensitivity="public_profile",
                        entity=project.get("name", ""),
                        source_ids=[str(project.get("id", ""))],
                        source_urls=[url] if url else [],
                        observed_at=project.get("lastUpdatedAt", "") or "",
                    )
                ],
            )
        )

    certificates = load_json(os.path.join(content_dir, "certificates.json")).get(
        "certificates", []
    )
    for cert in certificates:
        if cert.get("public") is not True:
            continue
        if cert.get("credentialUrl"):
            urls = [cert["credentialUrl"]]
        elif cert.get("filePath"):
            urls = [f"/certificates/{cert['filePath']}"]
        else:
            urls = []
        content = f"{cert.get('title', '')} issued by {cert.get('issuer', '')}."
        if cert.get("issueDate"):
            content += f" Issued {cert['issueDate']}."
        tags = cert.get("tags", []) or []
        if tags:
            content += f" Tags: {', '.join(tags)}."
        items.append(
            make_item(
                document_id=f"certificate-{cert.get('id', slugify(cert.get('title', 'certificate')))}",
                source_type="certificate",
                source_title=cert.get("title", ""),
                source_urls=urls,
                updated_at=cert.get("issueDate") or "",
                visibility="public",
                chunks=[
                    make_chunk(
                        content=content,
                        document_id="certifications",
                        section_id=f"certifications/{cert.get('id', '')}",
                        topic="credential",
                        verification_status="source_verified",
                        sensitivity="public_profile",
                        entity=cert.get("title", ""),
                        source_ids=[str(cert.get("id", ""))],
                        source_urls=urls,
                        observed_at=cert.get("issueDate") or "",
                    )
                ],
            )
        )

    milestones = load_json(os.path.join(content_dir, "milestones.json")).get("milestones", [])
    for milestone in milestones:
        if milestone.get("requiresOwnerConfirmation"):
            verification = "requires_owner_confirmation"
        else:
            verification = milestone.get("verificationStatus") or "source_verified"
        org = milestone.get("institution") or milestone.get("organization") or ""
        content = (
            f"{milestone.get('title', '')} — {milestone.get('type', '')}. "
            f"{org}. {milestone.get('period', '')}. {milestone.get('details', '')}"
        ).strip()
        if milestone.get("confirmationNotes"):
            content += f" Confirmation needed: {milestone['confirmationNotes']}"
        source_url = milestone.get("sourceUrl", "")
        items.append(
            make_item(
                document_id=f"milestone-{milestone.get('id', slugify(milestone.get('title', 'milestone')))}",
                source_type="milestone",
                source_title=milestone.get("title", ""),
                source_urls=[source_url] if source_url else [],
                updated_at="",
                visibility="public",
                chunks=[
                    make_chunk(
                        content=content,
                        document_id="milestones",
                        section_id=milestone.get("id", ""),
                        topic=milestone.get("type", "milestone"),
                        verification_status=verification,
                        sensitivity=milestone.get("sensitivity", "public_profile"),
                        entity=milestone.get("title", ""),
                        source_ids=[str(milestone.get("id", ""))],
                        source_urls=[source_url] if source_url else [],
                        observed_at="",
                    )
                ],
            )
        )

    return items


def publish_knowledge(items: list[dict[str, Any]]) -> bool:
    payload = {"knowledge": items}
    if os.path.exists(OUTPUT_FILE):
        try:
            existing = load_json(OUTPUT_FILE)
            if existing.get("knowledge") == items:
                log("No knowledge changes; published index left untouched")
                return False
        except Exception:
            pass

    os.makedirs(os.path.dirname(OUTPUT_FILE), exist_ok=True)
    staging = OUTPUT_FILE + ".tmp"
    try:
        with open(staging, "w", encoding="utf-8") as f:
            json.dump(payload, f, indent=2, ensure_ascii=False, sort_keys=True)
            f.write("\n")
        os.replace(staging, OUTPUT_FILE)
    except BaseException:
        if os.path.exists(staging):
            os.remove(staging)
        raise
    return True


def main() -> int:
    required = ["profile.json", "skills.json", "projects.json", "certificates.json", "milestones.json"]
    missing = [name for name in required if not os.path.exists(os.path.join(CONTENT_DIR, name))]
    if missing:
        log(f"ERROR: missing published content files in {CONTENT_DIR}: {missing}")
        log("Last successful knowledge index preserved")
        return 1

    try:
        items = build_knowledge_items(CONTENT_DIR)
        changed = publish_knowledge(items)
    except Exception as e:
        log(f"ERROR: knowledge ingestion failed: {e}")
        log("Last successful knowledge index preserved")
        return 1

    total_chunks = sum(len(i["chunks"]) for i in items)
    log(
        f"{'Published' if changed else 'Unchanged'}: {len(items)} knowledge items, "
        f"{total_chunks} chunks to {OUTPUT_FILE}"
    )
    print(json.dumps({"valid": True, "changed": changed, "itemCount": len(items), "chunkCount": total_chunks}))
    return 0


if __name__ == "__main__":
    sys.exit(main())
