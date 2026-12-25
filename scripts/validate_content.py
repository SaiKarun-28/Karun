import json
import os
import sys
from typing import Any

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROJECTS_FILE = os.environ.get(
    "PROJECTS_FILE", os.path.join(ROOT_DIR, "src", "content", "projects.json")
)
CERTIFICATES_FILE = os.environ.get(
    "CERTIFICATES_FILE", os.path.join(ROOT_DIR, "src", "content", "certificates.json")
)

REQUIRED_FIELDS = ["id", "source", "owner", "repository", "name", "description", "url", "primaryLanguage", "topics", "category", "featured", "published", "archived", "lastUpdatedAt", "syncedAt", "sourceHash"]
ALLOWED_URL_SCHEMES = ("http://", "https://")


def log(message: str) -> None:
    print(f"[validate_content] {message}", flush=True)


def load_json(path: str) -> Any:
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def validate_url(url: str | None) -> bool:
    if not url:
        return True
    return url.startswith(ALLOWED_URL_SCHEMES)


def validate_project(record: dict[str, Any], errors: list[str]) -> None:
    pid = record.get("id", "unknown")
    missing = [f for f in REQUIRED_FIELDS if f not in record]
    if missing:
        for field in missing:
            errors.append(f"Missing required field '{field}' in project '{pid}'")
        return

    if not record["id"] or not isinstance(record["id"], str):
        errors.append(f"Invalid 'id' in project '{pid}'")
    if not record["name"] or not isinstance(record["name"], str):
        errors.append(f"Invalid 'name' in project '{record['id']}'")
    if not isinstance(record["description"], str):
        errors.append(f"Invalid 'description' in project '{record['id']}'")
    if not record["url"] or not validate_url(record.get("url")):
        errors.append(f"Invalid 'url' in project '{record['id']}': {record.get('url')}")
    if not validate_url(record.get("demoUrl")):
        errors.append(f"Invalid 'demoUrl' in project '{record['id']}': {record.get('demoUrl')}")
    if not isinstance(record["topics"], list):
        errors.append(f"Invalid 'topics' in project '{record['id']}': must be a list")
    if not isinstance(record["featured"], bool):
        errors.append(f"Invalid 'featured' in project '{record['id']}': must be boolean")
    if not isinstance(record["published"], bool):
        errors.append(f"Invalid 'published' in project '{record['id']}': must be boolean")
    if not isinstance(record["archived"], bool):
        errors.append(f"Invalid 'archived' in project '{record['id']}': must be boolean")
    if not record["sourceHash"] or not isinstance(record["sourceHash"], str):
        errors.append(f"Invalid 'sourceHash' in project '{record['id']}'")


def validate_projects(projects: list[dict[str, Any]]) -> list[str]:
    errors: list[str] = []
    seen_ids: set[str] = set()
    for project in projects:
        pid = project.get("id", "unknown")
        if pid in seen_ids:
            errors.append(f"Duplicate project id: {pid}")
        seen_ids.add(pid)
        validate_project(project, errors)
    return errors


def validate_certificates(certificates: list[dict[str, Any]]) -> list[str]:
    errors: list[str] = []
    seen_ids: set[str] = set()
    for cert in certificates:
        cid = cert.get("id", "unknown")
        if cid in seen_ids:
            errors.append(f"Duplicate certificate id: {cid}")
        seen_ids.add(cid)
        if not cid or not isinstance(cid, str):
            errors.append(f"Certificate '{cid}' has invalid 'id'")
        if not cert.get("title") or not isinstance(cert.get("title"), str):
            errors.append(f"Certificate '{cid}' has invalid 'title'")
        if not cert.get("issuer") or not isinstance(cert.get("issuer"), str):
            errors.append(f"Certificate '{cid}' has invalid 'issuer'")
        if not isinstance(cert.get("tags", []), list):
            errors.append(f"Certificate '{cid}' has invalid 'tags': must be a list")
        credential_url = cert.get("credentialUrl")
        if credential_url is not None and (
            not isinstance(credential_url, str)
            or not credential_url.startswith(ALLOWED_URL_SCHEMES)
        ):
            errors.append(f"Certificate '{cid}' has invalid 'credentialUrl': {credential_url}")
        file_path = cert.get("filePath")
        if file_path is not None and not isinstance(file_path, str):
            errors.append(f"Certificate '{cid}' has invalid 'filePath'")
        if cert.get("public") is True and not credential_url and not file_path:
            errors.append(
                f"Public certificate '{cid}' requires a verification URL or a certificate file"
            )
        if cert.get("public") is not True and cert.get("public") is not False:
            errors.append(f"Certificate '{cid}' has invalid 'public': must be boolean")
    return errors


def main() -> None:
    errors: list[str] = []

    if not os.path.exists(PROJECTS_FILE):
        log(f"ERROR: {PROJECTS_FILE} not found")
        sys.exit(1)

    projects = load_json(PROJECTS_FILE).get("projects", [])
    log(f"Validating {len(projects)} projects")
    errors.extend(validate_projects(projects))

    certificate_count = 0
    if os.path.exists(CERTIFICATES_FILE):
        certificates = load_json(CERTIFICATES_FILE).get("certificates", [])
        certificate_count = len(certificates)
        log(f"Validating {certificate_count} certificates")
        errors.extend(validate_certificates(certificates))

    if errors:
        for e in errors:
            log(f"ERROR: {e}")
        sys.exit(1)

    log("Content is valid and ready for publication")
    print(
        json.dumps(
            {
                "valid": True,
                "projectCount": len(projects),
                "certificateCount": certificate_count,
            }
        )
    )


if __name__ == "__main__":
    main()
