import hashlib
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from typing import Any, Callable

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GITHUB_API = "https://api.github.com"
OWNER = os.environ.get("GITHUB_USERNAME", "SaiKarun-28")
TOKEN = os.environ.get("GITHUB_TOKEN", "")
DATA_DIR = os.environ.get("DATA_DIR", "")
OUTPUT_FILE = os.environ.get(
    "PROJECTS_FILE",
    os.path.join(DATA_DIR, "projects.json")
    if DATA_DIR
    else os.path.join(ROOT_DIR, "src", "content", "projects.json"),
)
OVERRIDES_FILE = os.path.join(ROOT_DIR, "data", "project-overrides.json")
EXCLUSION_LIST_ENV = os.environ.get("GITHUB_EXCLUSION_LIST", "")
REQUEST_TIMEOUT = int(os.environ.get("GITHUB_REQUEST_TIMEOUT_MS", "30000")) / 1000
MAX_RETRIES = int(os.environ.get("GITHUB_MAX_RETRIES", "3"))
RETRY_BACKOFF = int(os.environ.get("GITHUB_RETRY_BACKOFF_MS", "1000")) / 1000

ALLOWED_URL_SCHEMES = ("http://", "https://")
DEFAULT_EXCLUSIONS = {"karun-ai", "portfolio", "personal-website"}

HASH_FIELDS = [
    "id", "source", "owner", "repository", "name", "description", "url",
    "demoUrl", "primaryLanguage", "topics", "category", "featured",
    "published", "archived", "readmeSummary", "lastUpdatedAt",
]


class RepoFetchError(RuntimeError):
    pass


def log(message: str) -> None:
    print(f"[sync_github] {message}", flush=True)


def _http_get_with_headers(url: str, retries: int = MAX_RETRIES) -> tuple[Any, dict[str, str]]:
    headers = {"Accept": "application/vnd.github+json", "User-Agent": "karun-ai-sync"}
    if TOKEN:
        headers["Authorization"] = f"Bearer {TOKEN}"
    for attempt in range(retries + 1):
        try:
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=REQUEST_TIMEOUT) as resp:
                body = resp.read().decode("utf-8")
                resp_headers = {k.lower(): v for k, v in resp.headers.items()}
                return json.loads(body), resp_headers
        except urllib.error.HTTPError as e:
            if e.code == 403 and "rate limit" in str(e).lower():
                if attempt < retries:
                    wait = RETRY_BACKOFF * (2 ** attempt)
                    log(f"Rate limited, retrying in {wait:.1f}s (attempt {attempt + 1}/{retries + 1})")
                    time.sleep(wait)
                    continue
            raise
        except (urllib.error.URLError, OSError) as e:
            if attempt < retries:
                wait = RETRY_BACKOFF * (2 ** attempt)
                log(f"Request failed ({e}), retrying in {wait:.1f}s (attempt {attempt + 1}/{retries + 1})")
                time.sleep(wait)
                continue
            raise
    raise RuntimeError(f"Failed to fetch {url} after {retries + 1} attempts")


def http_get(url: str, retries: int = MAX_RETRIES) -> Any:
    data, _ = _http_get_with_headers(url, retries=retries)
    return data


def parse_next_link(link_header: str | None) -> str | None:
    if not link_header:
        return None
    for part in link_header.split(","):
        sections = part.split(";")
        if len(sections) < 2:
            continue
        url = sections[0].strip().strip("<>")
        params = {s.strip() for s in sections[1:]}
        if 'rel="next"' in params:
            return url
    return None


def fetch_all_pages(
    url: str,
    getter: Callable[[str], tuple[Any, dict[str, str]]] | None = None,
) -> list[dict[str, Any]]:
    get = getter or _http_get_with_headers
    results: list[dict[str, Any]] = []
    current: str | None = url
    while current:
        data, headers = get(current)
        if isinstance(data, list):
            results.extend(data)
        current = parse_next_link(headers.get("link"))
    return results


def fetch_repo_readme(owner: str, repo: str) -> str | None:
    url = f"{GITHUB_API}/repos/{owner}/{repo}/readme"
    try:
        data = http_get(url)
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return None
        raise RepoFetchError(f"README fetch failed for {owner}/{repo}: HTTP {e.code}")
    except (urllib.error.URLError, OSError) as e:
        raise RepoFetchError(f"README fetch failed for {owner}/{repo}: {e}")
    if isinstance(data, dict) and data.get("content"):
        import base64

        return base64.b64decode(data["content"]).decode("utf-8", errors="replace")
    return None


def is_valid_url(url: str | None) -> bool:
    if not url:
        return True
    return url.startswith(ALLOWED_URL_SCHEMES)


def sanitize_readme(content: str | None) -> str | None:
    if not content:
        return None
    content = re.sub(r"<script.*?</script>", "", content, flags=re.DOTALL | re.IGNORECASE)
    content = re.sub(r"javascript:|data:|vbscript:", "", content, flags=re.IGNORECASE)
    return content[:5000]


def compute_content_hash(record: dict[str, Any]) -> str:
    canonical_obj: dict[str, Any] = {}
    for field in HASH_FIELDS:
        value = record.get(field, "")
        if field == "topics":
            value = sorted(value or [])
        canonical_obj[field] = value
    canonical = json.dumps(canonical_obj, sort_keys=True, ensure_ascii=False)
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()[:16]


def categorize(language: str | None, topics: list[str]) -> str:
    topics_lower = [t.lower() for t in topics]
    if any(t in topics_lower for t in ("bart", "summarization", "generative-ai", "llm", "gpt")):
        return "Generative AI"
    if any(t in topics_lower for t in ("ai-agents", "automation", "langchain", "task-parsing")):
        return "AI Automation"
    if any(t in topics_lower for t in ("data-science", "eda")):
        return "Data Analysis"
    if any(t in topics_lower for t in ("machine-learning", "regression")):
        return "Machine Learning"
    if "nlp" in topics_lower:
        return "Generative AI"
    if language and "python" in language.lower():
        return "Data Analysis"
    return "Applications"


def load_overrides() -> dict[str, dict[str, Any]]:
    try:
        with open(OVERRIDES_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
        return {str(o.get("id", "")): o for o in data.get("overrides", [])}
    except FileNotFoundError:
        return {}


def discover_repos() -> list[dict[str, Any]]:
    exclusions = set(DEFAULT_EXCLUSIONS)
    if EXCLUSION_LIST_ENV:
        exclusions.update(x.strip() for x in EXCLUSION_LIST_ENV.split(",") if x.strip())

    overrides = load_overrides()
    url = f"{GITHUB_API}/users/{OWNER}/repos?type=public&per_page=100&sort=updated&direction=desc"
    repos = fetch_all_pages(url)

    discovered: list[dict[str, Any]] = []
    for repo in repos:
        if repo.get("private"):
            continue
        if repo.get("fork") or repo.get("archived"):
            continue
        name = repo.get("name", "")
        if name in exclusions:
            continue
        override = overrides.get(str(repo.get("id", "")), {})
        if override.get("excluded"):
            continue
        discovered.append(repo)
    return discovered


def build_project_record(
    repo: dict[str, Any],
    overrides: dict[str, dict[str, Any]],
    readme_fetcher: Callable[[str, str], str | None] | None = None,
) -> dict[str, Any]:
    fetch_readme = readme_fetcher or fetch_repo_readme
    repo_id = str(repo.get("id", ""))
    name = repo.get("name", "")
    full_name = repo.get("full_name", "")
    owner_login, repo_name = full_name.split("/", 1) if "/" in full_name else (OWNER, name)

    override = overrides.get(repo_id, {})

    readme = fetch_readme(owner_login, repo_name)

    topics = repo.get("topics", []) or []
    language = repo.get("language")
    category = override.get("category") or categorize(language, topics)

    url = repo.get("html_url") or f"https://github.com/{full_name}"

    record: dict[str, Any] = {
        "id": repo_id,
        "source": "github",
        "owner": owner_login,
        "repository": repo_name,
        "name": override.get("customTitle") or name.replace("-", " ").replace("_", " ").title(),
        "description": override.get("customDescription") or repo.get("description") or "",
        "url": url,
        "demoUrl": override.get("demoUrl") or None,
        "primaryLanguage": language or "",
        "topics": topics,
        "category": category,
        "featured": override.get("featured", False),
        "published": override.get("published", True),
        "archived": bool(repo.get("archived", False)),
        "readmeSummary": sanitize_readme(readme) if readme else None,
        "lastUpdatedAt": repo.get("updated_at", ""),
        "syncedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "sourceHash": "",
    }

    if not is_valid_url(record["url"]):
        raise ValueError(f"Invalid URL for {repo_name}: {record['url']}")
    if record["demoUrl"] and not is_valid_url(record["demoUrl"]):
        raise ValueError(f"Invalid demo URL for {repo_name}: {record['demoUrl']}")

    record["sourceHash"] = compute_content_hash(record)
    return record


def canonical_dataset(projects: list[dict[str, Any]]) -> list[dict[str, Any]]:
    canonical = []
    for project in projects:
        entry = {k: v for k, v in project.items() if k != "syncedAt"}
        canonical.append(entry)
    canonical.sort(key=lambda p: str(p.get("id", "")))
    return canonical


def load_existing_projects() -> list[dict[str, Any]] | None:
    if not os.path.exists(OUTPUT_FILE):
        return None
    with open(OUTPUT_FILE, "r", encoding="utf-8") as f:
        data = json.load(f)
    return data.get("projects", [])


def publish_projects(projects: list[dict[str, Any]]) -> bool:
    """Atomically publish candidate projects. Returns True if file changed."""
    existing = load_existing_projects()
    if existing is not None and canonical_dataset(existing) == canonical_dataset(projects):
        log("No content changes; published file left untouched")
        return False

    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import validate_content

    errors = validate_content.validate_projects(projects)
    if errors:
        for e in errors:
            log(f"ERROR: candidate validation failed: {e}")
        raise ValueError("candidate dataset failed validation; published file preserved")

    os.makedirs(os.path.dirname(OUTPUT_FILE), exist_ok=True)
    staging = OUTPUT_FILE + ".tmp"
    try:
        with open(staging, "w", encoding="utf-8") as f:
            json.dump({"projects": projects}, f, indent=2, ensure_ascii=False)
            f.write("\n")
        with open(staging, "r", encoding="utf-8") as f:
            staged = json.load(f)
        staged_errors = validate_content.validate_projects(staged.get("projects", []))
        if staged_errors:
            for e in staged_errors:
                log(f"ERROR: staged validation failed: {e}")
            raise ValueError("staged dataset failed validation; published file preserved")
        os.replace(staging, OUTPUT_FILE)
    except BaseException:
        if os.path.exists(staging):
            os.remove(staging)
        raise
    return True


def sort_projects(
    projects: list[dict[str, Any]], overrides: dict[str, dict[str, Any]]
) -> list[dict[str, Any]]:
    def display_order(p: dict[str, Any]) -> int:
        order = overrides.get(str(p.get("id", "")), {}).get("displayOrder")
        return order if isinstance(order, int) else 1_000_000

    result = sorted(projects, key=lambda p: p.get("name", ""))
    result = sorted(result, key=lambda p: p.get("lastUpdatedAt", ""), reverse=True)
    result = sorted(result, key=display_order)
    result = sorted(result, key=lambda p: bool(p.get("featured")), reverse=True)
    return result


def main() -> int:
    if not TOKEN:
        log("WARNING: GITHUB_TOKEN not set; unauthenticated requests are rate-limited")

    log(f"Discovering public repositories for {OWNER}")
    try:
        repos = discover_repos()
    except Exception as e:
        log(f"ERROR: repository discovery failed: {e}")
        log("Last successful published content preserved")
        return 1
    log(f"Found {len(repos)} eligible repositories")

    if not repos:
        log("ERROR: no eligible repositories discovered; refusing to publish empty dataset")
        log("Last successful published content preserved")
        return 1

    overrides = load_overrides()
    log(f"Loaded {len(overrides)} owner overrides")

    projects: list[dict[str, Any]] = []
    failures: list[str] = []
    for repo in repos:
        try:
            record = build_project_record(repo, overrides)
            projects.append(record)
            log(f"  synced: {record['repository']} ({record['category']})")
        except Exception as e:
            failures.append(f"{repo.get('name', 'unknown')}: {e}")
            log(f"  FAILED {repo.get('name', 'unknown')}: {e}")

    if failures:
        log(f"ERROR: {len(failures)} repository record(s) failed; dataset incomplete")
        for failure in failures:
            log(f"ERROR: partial failure: {failure}")
        log("Last successful published content preserved; candidate dataset discarded")
        return 1

    projects = sort_projects(projects, overrides)

    try:
        changed = publish_projects(projects)
    except Exception as e:
        log(f"ERROR: publication failed: {e}")
        log("Last successful published content preserved")
        return 1

    log(f"{'Published' if changed else 'Unchanged'}: {len(projects)} projects at {OUTPUT_FILE}")
    print(json.dumps({"valid": True, "changed": changed, "projectCount": len(projects)}))
    return 0


if __name__ == "__main__":
    sys.exit(main())
