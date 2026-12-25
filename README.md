# KARUN.AI

Professional portfolio of Karun — Data Science, Artificial Intelligence, and AI
Automation. Built with Next.js (App Router, TypeScript), file-based published
content, Python sync scripts, and a grounded chatbot (Gemini → hosted NVIDIA
NIM → Groq failover).

## Quick start

```bash
npm install
cp .env.example .env.local   # fill in real values; never commit .env.local
npm run dev                  # http://localhost:3000
```

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Local development server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint over the whole project |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | TypeScript tests (`tsx --test`, node:test) |
| `npm run test:python` | Python tests (`unittest discover`) |
| `npm run check` | Lint + typecheck + TS tests + Python tests + build |

## Environment

See `.env.example` for the full list. Highlights:

- Provider keys/models (server-side only): `GEMINI_API_KEY`/`GEMINI_MODEL`,
  `NVIDIA_NIM_API_KEY`/`NVIDIA_NIM_MODEL`, `GROQ_API_KEY`/`GROQ_MODEL`.
  Model IDs must be verified against account access — no defaults are assumed.
- Router bounds: `LLM_REQUEST_TIMEOUT_MS` (30000), `LLM_MAX_RETRIES` (2),
  `LLM_RETRY_BACKOFF_MS` (1000), `LLM_OVERALL_DEADLINE_MS` (60000).
- Chat rate limiting: set `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`
  to enforce limits across serverless instances. Without them, limits are
  per-instance (development fallback).
- `.env.local` is gitignored. If real credentials were ever pasted into a
  shared file or log, rotate them.

## Data flow (single source of published content)

```
GitHub API ──► scripts/sync_github.py ──┐
                                         ├─► src/content/projects.json ──► Projects page
data/certificates-manifest.json ─► scripts/sync_certificates.py ──┘      │
                                         └─► src/content/certificates.json ──► Certificates page
src/content/{profile,skills,milestones}.json ─────────────────────────────┘
        │
        ▼  scripts/validate_content.py, then scripts/ingest_knowledge.py
knowledge/index.json ──► src/server/retrieval ──► /api/chat ──► chatbot widget
```

- `src/content/*.json` is the one published source consumed by both the
  website and the chatbot retrieval service. There is no separate runtime
  `data/` copy.
- `scripts/sync_github.py` paginates GitHub (`Link: rel="next"`), keeps only
  public, non-fork, non-archived repositories (minus owner exclusions and
  `data/project-overrides.json` exclusions), and computes a content hash over
  every published field. If any repository fails to fetch/normalize, the
  candidate dataset is discarded and the last successful file is preserved.
  Publication is staged to a temp file, validated, then atomically replaced;
  an unchanged candidate leaves the file (and its `syncedAt`) untouched.
  A repository that becomes private or is deleted therefore disappears from
  the site and chatbot after the next successful sync.
- Certificates are owner-maintained in `data/certificates-manifest.json`.
  `scripts/sync_certificates.py` requires every public certificate to have a
  valid `https` verification URL **or** a `filePath` inside
  `public/certificates/` (existence, type, and size are checked; paths that
  escape the directory are rejected). Private records never reach the
  published file. Nothing is invented: missing links/dates stay missing.
- The scheduled workflow (`.github/workflows/scheduled-sync.yml`, every 6
  hours + manual dispatch) runs GitHub sync → certificate sync → validation →
  knowledge ingestion, and commits only if the published files actually
  changed. Any failure fails the job visibly and preserves last-known-good
  content. Deployment (`.github/workflows/deploy.yml`) runs only after a
  successful sync and fails visibly on error.

Run the pipeline manually:

```bash
python scripts/sync_github.py        # needs GITHUB_TOKEN, GITHUB_USERNAME
python scripts/sync_certificates.py
python scripts/validate_content.py
python scripts/ingest_knowledge.py
```

## Chatbot

- Retrieval is chunk-level over the published content: private/unpublished
  records are filtered out, only the top-ranked eligible chunks reach the
  model, and each chunk cites only its own record's URLs.
- `source_verified`, `source_conflict`, `requires_owner_confirmation`, and
  `not_verified` labels are preserved into the system prompt as explicit
  caveats; stale evidence (older than 180 days) is flagged with its date.
  Retrieved text is delimited as untrusted evidence and sanitized.
- Unknown questions return a deterministic "no verified information" answer
  without calling a provider. Provider failures return a safe generic
  message; provider internals stay in server logs (error codes only).
- `/api/health` returns only `{status, timestamp}` — no provider calls, no
  raw errors, no configuration details.

## Tests

Deterministic coverage for sync completeness/preservation, ingest source
mapping, retrieval filtering/caveats/staleness/prompt-injection, provider
failover (timeout+abort, transient retries, permanent errors, empty/
malformed output, fallback order), chat body limits/rate limiting/history
bounding, and the sync → published files → retrieval integration:

```bash
npm test                  # 98 TypeScript tests
npm run test:python       # 37 Python tests
```

## Owner inputs still required

1. **Certificate verification links/files**: every public certificate in
   `data/certificates-manifest.json` needs a verification URL or a file under
   `public/certificates/`. Until then certificate sync (and therefore the
   scheduled sync job) fails safely and preserves the last published file.
2. **Provider model IDs**: verify `GEMINI_MODEL`, `NVIDIA_NIM_MODEL`, and
   `GROQ_MODEL` against actual account access; adapters refuse to run
   unconfigured rather than guessing.
3. **LinkedIn URL**: set `linkedin` in `src/content/profile.json` only with
   the verified exact URL; it is hidden until then.
4. **Resume PDF**: supply the file and set `resume.available`/`filePath` in
   `src/content/profile.json`; the placeholder shows until then.
5. **Credentials**: rotate any real provider keys that were previously
   written to `.env.local` in plaintext-shared contexts, and set
   `UPSTASH_REDIS_REST_*` in production for cross-instance rate limiting.
