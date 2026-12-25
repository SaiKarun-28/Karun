"""Tests for scripts/ingest_knowledge.py (published content -> knowledge index)"""

import json
import os
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "scripts"))

import ingest_knowledge


class TestIngestKnowledge(unittest.TestCase):
    def setUp(self):
        self.content_dir = tempfile.mkdtemp()
        self.output_file = os.path.join(self.content_dir, "knowledge", "index.json")
        self._write_content(
            projects=[
                {
                    "id": "111", "repository": "public-repo", "name": "Public Repo",
                    "description": "Visible project", "url": "https://github.com/SaiKarun-28/public-repo",
                    "primaryLanguage": "Python", "topics": ["machine-learning"],
                    "category": "Machine Learning", "published": True, "archived": False,
                    "readmeSummary": None, "lastUpdatedAt": "2026-01-01",
                },
                {
                    "id": "222", "repository": "hidden-repo", "name": "Hidden Repo",
                    "description": "Unpublished project", "url": "https://github.com/SaiKarun-28/hidden-repo",
                    "primaryLanguage": "Python", "topics": [],
                    "category": "Applications", "published": False, "archived": False,
                    "readmeSummary": None, "lastUpdatedAt": "2026-01-01",
                },
            ]
        )

    def _write_content(self, projects):
        files = {
            "profile.json": {
                "name": "Karun", "positioning": "Data Science & AI Automation",
                "bio": "Bio text", "focusAreas": ["Data Science"],
                "github": {"url": "https://github.com/SaiKarun-28"},
                "contact": {"email": "a@example.com", "mobile": "+91 000"},
            },
            "skills.json": {"groups": [{"category": "Languages", "items": [
                {"name": "Python", "evidence": ["public-repo"]}
            ]}]},
            "projects.json": {"projects": projects},
            "certificates.json": {"certificates": [
                {"id": "cert-public", "title": "Public Cert", "issuer": "Issuer",
                 "issueDate": "2025-01-01", "credentialUrl": "https://example.com/verify",
                 "tags": ["cloud"], "public": True},
                {"id": "cert-private", "title": "Private Cert", "issuer": "Issuer",
                 "issueDate": "2025-01-01", "credentialUrl": None,
                 "tags": [], "public": False},
            ]},
            "milestones.json": {"milestones": [
                {"id": "ms-1", "type": "internship", "title": "Intern Role",
                 "organization": "Org", "period": "2025", "details": "Did things",
                 "sourceUrl": "https://example.com/resume.pdf",
                 "verificationStatus": "source_verified",
                 "requiresOwnerConfirmation": True,
                 "sensitivity": "public_profile",
                 "confirmationNotes": "Confirm dates"}
            ]},
        }
        for name, data in files.items():
            with open(os.path.join(self.content_dir, name), "w") as f:
                json.dump(data, f)

    def _build(self):
        return ingest_knowledge.build_knowledge_items(self.content_dir)

    def test_chunk_source_urls_are_actual_record_urls(self):
        items = self._build()
        project = next(i for i in items if i["sourceType"] == "project" and i["sourceTitle"] == "Public Repo")
        self.assertEqual(project["chunks"][0]["source_urls"], ["https://github.com/SaiKarun-28/public-repo"])
        self.assertEqual(project["chunks"][0]["source_ids"], ["111"])
        cert = next(i for i in items if i["sourceType"] == "certificate")
        self.assertEqual(cert["chunks"][0]["source_urls"], ["https://example.com/verify"])

    def test_unpublished_project_not_public_and_private_cert_excluded(self):
        items = self._build()
        hidden = next(i for i in items if i["sourceTitle"] == "Hidden Repo")
        self.assertEqual(hidden["visibility"], "private")
        self.assertEqual(hidden["chunks"][0]["verification_status"], "not_verified")
        titles = [i["sourceTitle"] for i in items]
        self.assertNotIn("Private Cert", titles)

    def test_milestone_requires_owner_confirmation_preserved(self):
        items = self._build()
        milestone = next(i for i in items if i["sourceType"] == "milestone")
        self.assertEqual(milestone["chunks"][0]["verification_status"], "requires_owner_confirmation")

    def test_deleted_repo_disappears_after_reingest(self):
        before = [i["sourceTitle"] for i in self._build()]
        self.assertIn("Public Repo", before)
        remaining = {
            "id": "333", "repository": "other-repo", "name": "Other Repo",
            "description": "Other", "url": "https://github.com/SaiKarun-28/other-repo",
            "primaryLanguage": "Python", "topics": [],
            "category": "Applications", "published": True, "archived": False,
            "readmeSummary": None, "lastUpdatedAt": "2026-01-01",
        }
        self._write_content(projects=[remaining])
        after = [i["sourceTitle"] for i in self._build()]
        self.assertNotIn("Public Repo", after)
        self.assertIn("Other Repo", after)

    def test_main_publishes_and_is_idempotent(self):
        with patch.object(ingest_knowledge, "CONTENT_DIR", self.content_dir), \
             patch.object(ingest_knowledge, "OUTPUT_FILE", self.output_file):
            self.assertEqual(ingest_knowledge.main(), 0)
            with open(self.output_file, "rb") as f:
                first = f.read()
            self.assertEqual(ingest_knowledge.main(), 0)
            with open(self.output_file, "rb") as f:
                second = f.read()
            self.assertEqual(first, second)


if __name__ == "__main__":
    unittest.main()
