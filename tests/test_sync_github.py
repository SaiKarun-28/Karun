"""Tests for scripts/sync_github.py"""

import json
import os
import sys
import tempfile
import unittest
import urllib.error
from unittest.mock import patch

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "scripts"))

import sync_github


class TestSyncGitHub(unittest.TestCase):
    def setUp(self):
        self.no_readme = lambda owner, repo: None
        self.sample_repo = {
            "id": 12345,
            "name": "test-repo",
            "full_name": "SaiKarun-28/test-repo",
            "owner": {"login": "SaiKarun-28"},
            "description": "A test repository",
            "language": "Python",
            "topics": ["machine-learning", "python"],
            "fork": False,
            "archived": False,
            "updated_at": "2026-01-01T00:00:00Z",
            "html_url": "https://github.com/SaiKarun-28/test-repo",
        }

    def test_is_valid_url(self):
        self.assertTrue(sync_github.is_valid_url("https://github.com/SaiKarun-28/repo"))
        self.assertTrue(sync_github.is_valid_url(None))
        self.assertFalse(sync_github.is_valid_url("javascript:alert(1)"))
        self.assertFalse(sync_github.is_valid_url("ftp://example.com"))

    def test_sanitize_readme(self):
        self.assertIsNone(sync_github.sanitize_readme(None))
        result = sync_github.sanitize_readme("Hello <script>alert(1)</script> World")
        self.assertNotIn("<script>", result)
        self.assertIn("Hello", result)

    def test_compute_content_hash(self):
        record = {
            "name": "Test Project",
            "description": "A test",
            "primaryLanguage": "Python",
            "topics": ["ml", "python"],
            "category": "Machine Learning",
        }
        h1 = sync_github.compute_content_hash(record)
        h2 = sync_github.compute_content_hash(record)
        self.assertEqual(h1, h2)
        self.assertEqual(len(h1), 16)

    def test_categorize(self):
        self.assertEqual(sync_github.categorize("Python", ["ai-agents", "langchain"]), "AI Automation")
        self.assertEqual(sync_github.categorize("Python", ["machine-learning", "pandas"]), "Machine Learning")
        self.assertEqual(sync_github.categorize("Python", ["nlp", "bart"]), "Generative AI")
        self.assertEqual(sync_github.categorize("Python", ["data-science", "eda"]), "Data Analysis")
        self.assertEqual(sync_github.categorize("TypeScript", ["web"]), "Applications")

    def test_build_project_record(self):
        overrides = {}
        record = sync_github.build_project_record(self.sample_repo, overrides, readme_fetcher=self.no_readme)
        self.assertEqual(record["id"], "12345")
        self.assertEqual(record["repository"], "test-repo")
        self.assertEqual(record["primaryLanguage"], "Python")
        self.assertEqual(record["topics"], ["machine-learning", "python"])
        self.assertTrue(record["sourceHash"])
        self.assertEqual(record["category"], "Machine Learning")

    def test_build_project_record_with_override(self):
        overrides = {
            "12345": {
                "id": "12345",
                "customTitle": "Custom Title",
                "customDescription": "Custom description",
                "category": "Custom Category",
                "featured": True,
                "published": True,
                "demoUrl": "https://demo.example.com",
            }
        }
        record = sync_github.build_project_record(self.sample_repo, overrides, readme_fetcher=self.no_readme)
        self.assertEqual(record["name"], "Custom Title")
        self.assertEqual(record["description"], "Custom description")
        self.assertEqual(record["category"], "Custom Category")
        self.assertTrue(record["featured"])
        self.assertEqual(record["demoUrl"], "https://demo.example.com")

    def test_build_project_record_invalid_url(self):
        repo = dict(self.sample_repo)
        repo["html_url"] = "javascript:alert(1)"
        overrides = {}
        with self.assertRaises(ValueError):
            sync_github.build_project_record(repo, overrides, readme_fetcher=self.no_readme)

    def test_discover_repos_excludes_forks_and_archived(self):
        repos = [
            dict(self.sample_repo, name="good-repo", fork=False, archived=False),
            dict(self.sample_repo, name="forked-repo", fork=True, archived=False),
            dict(self.sample_repo, name="archived-repo", fork=False, archived=True),
        ]
        with patch.object(sync_github, "fetch_all_pages", return_value=repos):
            result = sync_github.discover_repos()
            self.assertEqual(len(result), 1)
            self.assertEqual(result[0]["name"], "good-repo")

    def test_fetch_all_pages_follows_next_link(self):
        page1 = [dict(self.sample_repo, name="repo-1")]
        page2 = [dict(self.sample_repo, name="repo-2")]

        def getter(url):
            if "page=2" in url:
                return page2, {}
            return page1, {"link": '<https://api.github.com/user/repos?page=2>; rel="next"'}

        result = sync_github.fetch_all_pages("https://api.github.com/user/repos?page=1", getter=getter)
        self.assertEqual([r["name"] for r in result], ["repo-1", "repo-2"])

    def test_parse_next_link(self):
        header = '<https://x/?page=2>; rel="next", <https://x/?page=5>; rel="last"'
        self.assertEqual(sync_github.parse_next_link(header), "https://x/?page=2")
        self.assertIsNone(sync_github.parse_next_link('<https://x/>; rel="last"'))
        self.assertIsNone(sync_github.parse_next_link(None))

    def test_discover_repos_excludes_private_and_override_excluded(self):
        repos = [
            dict(self.sample_repo, id=1, name="good-repo", private=False),
            dict(self.sample_repo, id=2, name="private-repo", private=True),
            dict(self.sample_repo, id=3, name="excluded-repo", private=False),
        ]
        overrides = {"3": {"id": "3", "excluded": True}}
        with patch.object(sync_github, "fetch_all_pages", return_value=repos), \
             patch.object(sync_github, "load_overrides", return_value=overrides):
            result = sync_github.discover_repos()
        self.assertEqual([r["name"] for r in result], ["good-repo"])

    def test_content_hash_includes_all_published_fields(self):
        base = {
            "id": "1", "source": "github", "owner": "SaiKarun-28",
            "repository": "r", "name": "R", "description": "d",
            "url": "https://github.com/SaiKarun-28/r", "demoUrl": None,
            "primaryLanguage": "Python", "topics": ["a", "b"],
            "category": "Data Science", "featured": False,
            "published": True, "archived": False, "readmeSummary": None,
            "lastUpdatedAt": "2026-01-01T00:00:00Z",
        }
        h1 = sync_github.compute_content_hash(base)
        reordered = dict(base, topics=["b", "a"])
        self.assertEqual(h1, sync_github.compute_content_hash(reordered))
        self.assertNotEqual(h1, sync_github.compute_content_hash(dict(base, demoUrl="https://demo.example.com")))
        self.assertNotEqual(h1, sync_github.compute_content_hash(dict(base, url="https://github.com/SaiKarun-28/other")))
        self.assertNotEqual(h1, sync_github.compute_content_hash(dict(base, featured=True)))
        self.assertNotEqual(h1, sync_github.compute_content_hash(dict(base, readmeSummary="hello")))

    def test_fetch_repo_readme_404_returns_none_and_500_raises(self):
        err404 = urllib.error.HTTPError("https://x", 404, "Not Found", {}, None)
        with patch.object(sync_github, "http_get", side_effect=err404):
            self.assertIsNone(sync_github.fetch_repo_readme("SaiKarun-28", "missing"))
        err500 = urllib.error.HTTPError("https://x", 500, "Server Error", {}, None)
        with patch.object(sync_github, "http_get", side_effect=err500):
            with self.assertRaises(sync_github.RepoFetchError):
                sync_github.fetch_repo_readme("SaiKarun-28", "broken")

    def test_main_preserves_published_on_partial_failure(self):
        tmp = tempfile.mkdtemp()
        out_file = os.path.join(tmp, "projects.json")
        sentinel = '{"projects": [{"id": "keep-me"}]}\n'
        with open(out_file, "w") as f:
            f.write(sentinel)
        bad_repo = dict(self.sample_repo, id=999, name="bad-repo", html_url="javascript:alert(1)")
        with patch.object(sync_github, "discover_repos", return_value=[self.sample_repo, bad_repo]), \
             patch.object(sync_github, "fetch_repo_readme", return_value=None), \
             patch.object(sync_github, "OUTPUT_FILE", out_file):
            code = sync_github.main()
        self.assertEqual(code, 1)
        with open(out_file) as f:
            self.assertEqual(f.read(), sentinel)

    def test_main_publishes_then_idempotent(self):
        tmp = tempfile.mkdtemp()
        out_file = os.path.join(tmp, "projects.json")
        with patch.object(sync_github, "discover_repos", return_value=[self.sample_repo]), \
             patch.object(sync_github, "fetch_repo_readme", return_value="# Hello"), \
             patch.object(sync_github, "OUTPUT_FILE", out_file):
            self.assertEqual(sync_github.main(), 0)
            with open(out_file, "rb") as f:
                first = f.read()
            data = json.loads(first)
            self.assertEqual(len(data["projects"]), 1)
            self.assertEqual(data["projects"][0]["repository"], "test-repo")
            self.assertEqual(sync_github.main(), 0)
            with open(out_file, "rb") as f:
                second = f.read()
            self.assertEqual(first, second)


if __name__ == "__main__":
    unittest.main()
