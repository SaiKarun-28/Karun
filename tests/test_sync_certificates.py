"""Tests for scripts/sync_certificates.py"""

import json
import os
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "scripts"))

import sync_certificates


def valid_cert(**overrides):
    cert = {
        "id": "cert-1",
        "title": "Test Certificate",
        "issuer": "Test Issuer",
        "issueDate": "2025-10-31",
        "credentialUrl": "https://example.com/verify/cert-1",
        "tags": ["cloud", "gcp"],
        "public": True,
    }
    cert.update(overrides)
    return cert


class TestSyncCertificates(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.mkdtemp()
        self.src_file = os.path.join(self.temp_dir, "certificates-manifest.json")
        self.out_file = os.path.join(self.temp_dir, "data", "certificates.json")
        self.cert_files_dir = os.path.join(self.temp_dir, "certificates")
        os.makedirs(self.cert_files_dir, exist_ok=True)

    def _write_certificates(self, certs):
        with open(self.src_file, "w") as f:
            json.dump({"certificates": certs}, f)

    def _patches(self):
        return (
            patch.object(sync_certificates, "CERTIFICATES_SRC", self.src_file),
            patch.object(sync_certificates, "CERTIFICATES_OUT", self.out_file),
            patch.object(sync_certificates, "CERT_FILES_DIR", self.cert_files_dir),
        )

    def _run_main(self):
        p1, p2, p3 = self._patches()
        with p1, p2, p3:
            sync_certificates.main()

    def test_validate_valid_certificate(self):
        self._write_certificates([valid_cert()])
        self._run_main()
        with open(self.out_file) as f:
            data = json.load(f)
        self.assertEqual(len(data["certificates"]), 1)
        self.assertEqual(data["certificates"][0]["credentialUrl"], "https://example.com/verify/cert-1")
        self.assertTrue(data["certificates"][0]["sourceHash"])

    def test_validate_duplicate_id(self):
        self._write_certificates([valid_cert(), valid_cert()])
        with self.assertRaises(SystemExit) as ctx:
            self._run_main()
        self.assertEqual(ctx.exception.code, 1)

    def test_validate_invalid_credential_url(self):
        self._write_certificates([valid_cert(credentialUrl="javascript:alert(1)")])
        with self.assertRaises(SystemExit) as ctx:
            self._run_main()
        self.assertEqual(ctx.exception.code, 1)

    def test_public_certificate_requires_url_or_file(self):
        self._write_certificates([valid_cert(credentialUrl=None)])
        with self.assertRaises(SystemExit) as ctx:
            self._run_main()
        self.assertEqual(ctx.exception.code, 1)

    def test_skips_non_public_certificate(self):
        self._write_certificates([
            valid_cert(),
            valid_cert(id="cert-2", title="Private Cert", credentialUrl=None, public=False),
        ])
        self._run_main()
        with open(self.out_file) as f:
            data = json.load(f)
        self.assertEqual(len(data["certificates"]), 1)
        self.assertEqual(data["certificates"][0]["id"], "cert-1")

    def test_valid_file_reference_passes(self):
        with open(os.path.join(self.cert_files_dir, "cert-1.pdf"), "wb") as f:
            f.write(b"%PDF-1.4 test")
        self._write_certificates([valid_cert(credentialUrl=None, filePath="cert-1.pdf")])
        self._run_main()
        with open(self.out_file) as f:
            data = json.load(f)
        self.assertEqual(data["certificates"][0]["filePath"], "cert-1.pdf")

    def test_missing_file_fails(self):
        self._write_certificates([valid_cert(credentialUrl=None, filePath="missing.pdf")])
        with self.assertRaises(SystemExit) as ctx:
            self._run_main()
        self.assertEqual(ctx.exception.code, 1)

    def test_path_traversal_rejected(self):
        self._write_certificates([valid_cert(credentialUrl=None, filePath="../secret.pdf")])
        with self.assertRaises(SystemExit) as ctx:
            self._run_main()
        self.assertEqual(ctx.exception.code, 1)

    def test_unsupported_extension_fails(self):
        with open(os.path.join(self.cert_files_dir, "cert-1.exe"), "wb") as f:
            f.write(b"MZ")
        self._write_certificates([valid_cert(credentialUrl=None, filePath="cert-1.exe")])
        with self.assertRaises(SystemExit) as ctx:
            self._run_main()
        self.assertEqual(ctx.exception.code, 1)

    def test_failure_preserves_published_output(self):
        os.makedirs(os.path.dirname(self.out_file), exist_ok=True)
        sentinel = '{"certificates": [{"id": "keep-me"}]}\n'
        with open(self.out_file, "w") as f:
            f.write(sentinel)
        self._write_certificates([valid_cert(credentialUrl=None)])
        with self.assertRaises(SystemExit) as ctx:
            self._run_main()
        self.assertEqual(ctx.exception.code, 1)
        with open(self.out_file) as f:
            self.assertEqual(f.read(), sentinel)

    def test_idempotent_second_run_unchanged(self):
        self._write_certificates([valid_cert()])
        self._run_main()
        with open(self.out_file, "rb") as f:
            first = f.read()
        self._run_main()
        with open(self.out_file, "rb") as f:
            second = f.read()
        self.assertEqual(first, second)

    def test_compute_source_hash_deterministic(self):
        cert = valid_cert()
        h1 = sync_certificates.compute_source_hash(cert)
        h2 = sync_certificates.compute_source_hash(cert)
        self.assertEqual(h1, h2)
        self.assertEqual(len(h1), 16)
        other = valid_cert(credentialUrl="https://example.com/other")
        self.assertNotEqual(h1, sync_certificates.compute_source_hash(other))


if __name__ == "__main__":
    unittest.main()
