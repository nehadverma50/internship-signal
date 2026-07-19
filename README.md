# Internship Signal

Internship Signal is a privacy-conscious portfolio project for turning an internship search into a focused, evidence-led workflow. It discovers relevant AI and software roles, compares each description with a candidate profile, creates role-specific resume guidance, and keeps the application journey in one place.

The repository ships with synthetic candidate and job fixtures so the product can be explored without exposing real contact details, resumes, or application records.

## What it does

- Discovers internship and part-time opportunities from configurable structured job-board feeds.
- Filters for AI, machine learning, data science, research, and AI-adjacent software roles in the UK or with compatible remote scope.
- Scores role fit and surfaces eligibility signals, including timetable and work-authorisation checks.
- Separates truthful, natural keyword additions from skills that remain genuine gaps.
- Produces a compact, ATS-readable one-page resume draft for each selected role.
- Tracks applications through saved, preparing, applied, interview, offer, and closed states.
- Records status changes and links a saved resume to its application record.
- Supports manual role import when a listing is not available through a configured feed.

Match scores are prioritisation heuristics, not hiring predictions or ATS guarantees. The employer's current listing remains the authoritative source for dates, eligibility, and application requirements.

## Product flow

```text
Structured job feeds or manual import
                  |
                  v
       Normalise and deduplicate
                  |
                  v
 Relevance, location, and eligibility rules
                  |
                  v
 Candidate evidence and role-language analysis
            /                 \
           v                   v
 One-page resume draft   Application tracker
```

The interface is organised into three connected workspaces:

1. **Opportunity inbox** — search, filter, inspect source signals, and select a role.
2. **Resume studio** — review strengths, missing terms, truthful rewrites, and download the tailored PDF.
3. **Application tracker** — update progress, next actions, notes, and the resume associated with each application.

## Architecture

| Layer | Responsibility |
| --- | --- |
| Next.js App Router + React | Dashboard UI, authenticated pages, and route handlers |
| vinext + Vite | Cloudflare-compatible development and build pipeline |
| Discovery engine | Feed ingestion, normalisation, deduplication, relevance rules, and eligibility checks |
| Resume engine | Evidence-aware content selection, keyword coverage, and client-side PDF generation |
| Drizzle ORM + D1 | Jobs, discovery runs, candidate profile versions, applications, and event history |
| R2 | Private storage for generated resume documents |
| Cloudflare Worker | Runtime entry point and asset/image handling |

Key locations:

- `app/components/` contains the inbox, resume studio, and tracker views.
- `app/lib/discovery.ts` contains source adapters and role-screening rules.
- `app/lib/resume-content.ts` and `app/lib/resume-pdf.ts` build tailored resume content and PDFs.
- `app/api/` exposes authenticated jobs, discovery, document, and application endpoints.
- `db/schema.ts` defines the data model; `drizzle/0000_initial.sql` is the initial migration.
- `.openai/hosting.json` maps the D1 and R2 bindings used by the runtime.

## Run locally

### Prerequisites

- Node.js 22.13 or newer
- npm
- Python 3 for the migration validation script

Install dependencies and start the development server:

```bash
npm ci
npm run dev
```

The checked-in application uses authenticated runtime headers and Cloudflare bindings. Read-only demo content is defined in source, while database-backed discovery, document storage, and tracker mutations require compatible `DB` (D1) and `FILES` (R2) bindings. Apply `drizzle/0000_initial.sql` through the deployment workflow before using persistent features.

Useful checks:

```bash
node --test scripts/discovery-rules.test.mjs
python scripts/validate_migration.py
npm run lint
npm run build
```

Generate a new Drizzle migration after an intentional schema change:

```bash
npm run db:generate
```

## Configure live ATS sources

Live discovery is opt-in. Set `INTERNSHIP_SIGNAL_SOURCES` to a JSON array of supported applicant-tracking-system boards. Each entry needs a provider, the board slug used by that provider, and the company label shown in the interface.

```json
[
  {
    "provider": "ashby",
    "board": "example-company",
    "company": "Example Company"
  },
  {
    "provider": "greenhouse",
    "board": "example-board",
    "company": "Example Organisation"
  }
]
```

Supported providers are `ashby` and `greenhouse`. Supply the JSON as a server-side environment variable through your local or hosted runtime; do not hard-code a personal watchlist into the public repository. Leave it unset to keep live board scanning disabled. The checked-in inbox continues to use synthetic demo fixtures so the UI remains understandable without live sources.

Before configuring a board, confirm that its structured endpoint is intended for public job listings and follow the provider's terms, access controls, and reasonable request-rate expectations.

## Demo fixtures

The public fixture data is intentionally fictional:

- `app/data/candidate.ts` describes a synthetic candidate and evidence inventory.
- `app/data/jobs.ts` provides illustrative roles and analysis outputs.

Use those files to understand the data shape. If you adapt the project for personal use, keep real candidate records, employer notes, and generated documents outside version control or load them from an authenticated data store.

## Privacy and responsible use

- Never commit real contact information, resumes, application notes, access tokens, or generated PDFs.
- Keep credentials in runtime secrets or local environment files; the repository ignores common secret formats.
- Treat job-board access rules and terms of service as constraints. Prefer documented, structured endpoints and conservative request intervals.
- Revalidate every role on the employer's official page before applying.
- Do not add a skill or achievement to a resume unless the candidate can support it with evidence.
- Review generated content before use. This project assists human judgement; it does not automate application submission.

This is a portfolio implementation, not a production security certification. Review authentication, data retention, observability, rate limits, and deployment controls before adapting it for broader use.

## License

Released under the [MIT License](LICENSE).
