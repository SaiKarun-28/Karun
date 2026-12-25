"""Tests for scripts/validate_content.py"""

import json
import os
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "scripts"))

import validate_content


class TestValidateContent(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.mkdtemp()
        self.projects_file = os.path.join(self.temp_dir, "projects.json")
        self.certificates_file = os.path.join(self.temp_dir, "missing-certificates.json")

    def _write_projects(self, projects):
        with open(self.projects_file, "w") as f:
            json.dump({"projects": projects}, f)

    def test_validate_valid_project(self):
        self._write_projects([
            {
                "id": "1",
                "source": "github",
                "owner": "SaiKarun-28",
                "repository": "test-repo",
                "name": "Test Repo",
                "description": "A test",
                "url": "https://github.com/SaiKarun-28/test-repo",
                "demoUrl": None,
                "primaryLanguage": "Python",
                "topics": ["ml"],
                "category": "Machine Learning",
                "featured": True,
                "published": True,
                "archived": False,
                "lastUpdatedAt": "2026-01-01T00:00:00Z",
                "syncedAt": "2026-01-01T00:00:00Z",
                "sourceHash": "abc123",
            }
        ])
        with patch.object(validate_content, "PROJECTS_FILE", self.projects_file), \
             patch.object(validate_content, "CERTIFICATES_FILE", self.certificates_file):
            try:
                validate_content.main()
            except SystemExit as e:
                self.assertEqual(e.code, 0)

    def test_validate_missing_required_field(self):
        self._write_projects([
            {
                "id": "1",
                "source": "github",
                # missing many required fields
            }
        ])
        with patch.object(validate_content, "PROJECTS_FILE", self.projects_file), \
             patch.object(validate_content, "CERTIFICATES_FILE", self.certificates_file):
            with self.assertRaises(SystemExit) as ctx:
                validate_content.main()
            self.assertEqual(ctx.exception.code, 1)

    def test_validate_duplicate_id(self):
        project = {
            "id": "1",
            "source": "github",
            "owner": "SaiKarun-28",
            "repository": "test-repo",
            "name": "Test Repo",
            "description": "A test",
            "url": "https://github.com/SaiKarun-28/test-repo",
            "demoUrl": None,
            "primaryLanguage": "Python",
            "topics": ["ml"],
            "category": "Machine Learning",
            "featured": True,
            "published": True,
            "archived": False,
            "lastUpdatedAt": "2026-01-01T00:00:00Z",
            "syncedAt": "2026-01-01T00:00:00Z",
            "sourceHash": "abc123",
        }
        self._write_projects([project, dict(project)])
        with patch.object(validate_content, "PROJECTS_FILE", self.projects_file), \
             patch.object(validate_content, "CERTIFICATES_FILE", self.certificates_file):
            with self.assertRaises(SystemExit) as ctx:
                validate_content.main()
            self.assertEqual(ctx.exception.code, 1)

    def test_validate_invalid_url(self):
        project = {
            "id": "1",
            "source": "github",
            "owner": "SaiKarun-28",
            "repository": "test-repo",
            "name": "Test Repo",
            "description": "A test",
            "url": "javascript:alert(1)",
            "demoUrl": None,
            "primaryLanguage": "Python",
            "topics": ["ml"],
            "category": "Machine Learning",
            "featured": True,
            "published": True,
            "archived": False,
            "lastUpdatedAt": "2026-01-01T00:00:00Z",
            "syncedAt": "2026-01-01T00:00:00Z",
            "sourceHash": "abc123",
        }
        self._write_projects([project])
        with patch.object(validate_content, "PROJECTS_FILE", self.projects_file), \
             patch.object(validate_content, "CERTIFICATES_FILE", self.certificates_file):
            with self.assertRaises(SystemExit) as ctx:
                validate_content.main()
            self.assertEqual(ctx.exception.code, 1)

    def test_validate_public_certificate_requires_url_or_file(self):
        errors = validate_content.validate_certificates([
            {"id": "c1", "title": "T", "issuer": "I", "issueDate": None,
             "credentialUrl": None, "tags": [], "public": True}
        ])
        self.assertTrue(any("requires a verification URL" in e for e in errors))
        errors_ok = validate_content.validate_certificates([
            {"id": "c1", "title": "T", "issuer": "I", "issueDate": None,
             "credentialUrl": "https://example.com/v", "tags": [], "public": True}
        ])
        self.assertEqual(errors_ok, [])


if __name__ == "__main__":
    unittest.main()
