import hashlib
import json
import os
import sys
from datetime import datetime
from typing import Any
from urllib.parse import urlparse

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.environ.get("DATA_DIR", os.path.join(ROOT_DIR, "data"))
CERTIFICATES_SRC = os.environ.get(
    "CERTIFICATES_MANIFEST", os.path.join(DATA_DIR, "certificates-manifest.json")
)
CERTIFICATES_OUT = os.environ.get(
    "CERTIFICATES_OUT", os.path.join(ROOT_DIR, "src", "content", "certificates.json")
)
CERT_FILES_DIR = os.environ.get(
    "CERTIFICATES_DIR", os.path.join(ROOT_DIR, "public", "certificates")
)

MAX_FILE_SIZE_MB = 10
ALLOWED_FILE_EXTENSIONS = {".pdf", ".png", ".jpg", ".jpeg", ".webp"}
ALLOWED_URL_SCHEMES = ("http://", "https://")


def log(message: str) -> None:
    print(f"[sync_certificates] {message}", flush=True)


def load_json(path: str) -> Any:
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def save_json(path: str, data: Any) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)


def compute_source_hash(record: dict[str, Any]) -> str:
    canonical = json.dumps(
        {
            "id": record.get("id", ""),
            "title": record.get("title", ""),
            "issuer": record.get("issuer", ""),
            "issueDate": record.get("issueDate"),
            "credentialUrl": record.get("credentialUrl"),
            "filePath": record.get("filePath"),
            "tags": sorted(record.get("tags", []) or []),
        },
        sort_keys=True,
    )
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()[:16]


def is_valid_credential_url(url: Any) -> bool:
    if not isinstance(url, str) or not url.startswith(ALLOWED_URL_SCHEMES):
        return False
    return bool(urlparse(url).netloc)


def resolve_certificate_file(file_path: str) -> tuple[str | None, str | None]:
    """Resolve a manifest-relative file path inside CERT_FILES_DIR.

    Returns (absolute_path, error_message)."""
    if os.path.isabs(file_path) or "://" in file_path:
        return None, f"invalid file path: {file_path}"
    base = os.path.abspath(CERT_FILES_DIR)
    candidate = os.path.abspath(os.path.join(base, file_path))
    if os.path.commonpath([candidate, base]) != base:
        return None, f"file path escapes certificate directory: {file_path}"
    return candidate, None


def validate_certificate(record: dict[str, Any], errors: list[str]) -> None:
    cid = record.get("id", "unknown")

    if not record.get("id") or not isinstance(record.get("id"), str):
        errors.append(f"Certificate '{cid}' has invalid 'id'")
    if not record.get("title") or not isinstance(record.get("title"), str):
        errors.append(f"Certificate '{cid}' has invalid 'title'")
    if not record.get("issuer") or not isinstance(record.get("issuer"), str):
        errors.append(f"Certificate '{cid}' has invalid 'issuer'")
    if not isinstance(record.get("public"), bool):
        errors.append(f"Certificate '{cid}' has invalid 'public': must be boolean")

    tags = record.get("tags", [])
    if not isinstance(tags, list) or not all(isinstance(t, str) for t in tags):
        errors.append(f"Certificate '{cid}' has invalid 'tags': must be a list of strings")

    issue_date = record.get("issueDate")
    if issue_date is not None:
        parsed_ok = False
        if isinstance(issue_date, str):
            try:
                datetime.strptime(issue_date, "%Y-%m-%d")
                parsed_ok = True
            except ValueError:
                parsed_ok = False
        if not parsed_ok:
            errors.append(f"Certificate '{cid}' has invalid 'issueDate': {issue_date!r}")

    credential_url = record.get("credentialUrl")
    if credential_url is not None and not is_valid_credential_url(credential_url):
        errors.append(f"Certificate '{cid}' has invalid 'credentialUrl': {credential_url}")

    file_path = record.get("filePath")
    if file_path is not None:
        if not isinstance(file_path, str) or not file_path:
            errors.append(f"Certificate '{cid}' has invalid 'filePath'")
        else:
            _, ext = os.path.splitext(file_path)
            if ext.lower() not in ALLOWED_FILE_EXTENSIONS:
                errors.append(
                    f"Certificate '{cid}' has unsupported file type '{ext}': {file_path}"
                )
            resolved, resolve_error = resolve_certificate_file(file_path)
            if resolve_error:
                errors.append(f"Certificate '{cid}' {resolve_error}")
            elif not os.path.isfile(resolved):
                errors.append(f"Certificate '{cid}' file not found: {file_path}")
            else:
                size_mb = os.path.getsize(resolved) / (1024 * 1024)
                if size_mb > MAX_FILE_SIZE_MB:
                    errors.append(
                        f"Certificate '{cid}' file exceeds {MAX_FILE_SIZE_MB}MB: {size_mb:.1f}MB"
                    )

    if record.get("public") is True and not credential_url and not file_path:
        errors.append(
            f"Public certificate '{cid}' requires a verification URL or a certificate file"
        )


def build_published_record(cert: dict[str, Any]) -> dict[str, Any]:
    published: dict[str, Any] = {
        "id": cert["id"],
        "title": cert["title"],
        "issuer": cert["issuer"],
        "issueDate": cert.get("issueDate"),
        "credentialUrl": cert.get("credentialUrl"),
        "tags": cert.get("tags", []) or [],
        "public": True,
        "sourceHash": compute_source_hash(cert),
    }
    if cert.get("filePath"):
        published["filePath"] = cert["filePath"]
    return published


def publish_certificates(valid_certificates: list[dict[str, Any]]) -> bool:
    """Atomically publish validated public certificates. Returns True if changed."""
    candidate = {"certificates": valid_certificates}
    if os.path.exists(CERTIFICATES_OUT):
        try:
            existing = load_json(CERTIFICATES_OUT)
            if existing.get("certificates", []) == valid_certificates:
                log("No content changes; published file left untouched")
                return False
        except Exception:
            pass

    os.makedirs(os.path.dirname(CERTIFICATES_OUT), exist_ok=True)
    staging = CERTIFICATES_OUT + ".tmp"
    try:
        with open(staging, "w", encoding="utf-8") as f:
            json.dump(candidate, f, indent=2, ensure_ascii=False)
            f.write("\n")
        os.replace(staging, CERTIFICATES_OUT)
    except BaseException:
        if os.path.exists(staging):
            os.remove(staging)
        raise
    return True


def main() -> None:
    if not os.path.exists(CERTIFICATES_SRC):
        log(f"ERROR: Certificate manifest not found at {CERTIFICATES_SRC}")
        log("Last successful published content preserved")
        sys.exit(1)

    data = load_json(CERTIFICATES_SRC)
    certificates = data.get("certificates", [])
    log(f"Validating {len(certificates)} certificates from manifest")

    errors: list[str] = []
    seen_ids: set[str] = set()
    seen_hashes: set[str] = set()
    valid_certificates: list[dict[str, Any]] = []

    for cert in certificates:
        cid = cert.get("id", "unknown") if isinstance(cert, dict) else "unknown"
        if not isinstance(cert, dict):
            errors.append(f"Certificate entry is not an object: {cert!r}")
            continue
        if cid in seen_ids:
            errors.append(f"Duplicate certificate id: {cid}")
            continue
        seen_ids.add(cid)

        cert_errors: list[str] = []
        validate_certificate(cert, cert_errors)
        errors.extend(cert_errors)
        if cert_errors:
            continue

        if cert.get("public") is True:
            published = build_published_record(cert)
            if published["sourceHash"] in seen_hashes:
                errors.append(f"Duplicate certificate content hash: {published['sourceHash']}")
                continue
            seen_hashes.add(published["sourceHash"])
            valid_certificates.append(published)
        else:
            log(f"  skipping non-public certificate: {cid}")

    if errors:
        for e in errors:
            log(f"ERROR: {e}")
        log("Last successful published content preserved; candidate discarded")
        sys.exit(1)

    changed = publish_certificates(valid_certificates)
    log(
        f"{'Published' if changed else 'Unchanged'}: {len(valid_certificates)} "
        f"public certificates at {CERTIFICATES_OUT}"
    )
    print(json.dumps({"valid": True, "changed": changed, "certificateCount": len(valid_certificates)}))


if __name__ == "__main__":
    main()
