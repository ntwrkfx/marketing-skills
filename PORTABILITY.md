# Free CLI and self-hosted runtime migration

**Status: partial implementation — December 1, 2026.** This document separates
the portable scaffold from Graphed-dependent marketing capabilities.

## Working design (source implementation, not production acceptance)

| Previous command/service | Portable local alternative | State |
| --- | --- | --- |
| `graphed plugins list` | `node scripts/marketing.mjs list` | Implemented |
| `graphed init` | `node scripts/marketing.mjs init <slug>` | Implemented |
| `graphed plugins add` | `node scripts/marketing.mjs add <kit> --project <path>` | Staging only |
| `graphed plugins validate` | `node scripts/marketing.mjs validate` | Catalog shape/path validation only |
| `graphed deploy` | `docker compose --profile production up -d --build` | Local scaffold only, bound to loopback |
| `graphed jobs run` | `docker compose --profile jobs run --rm job npm run job:<name>` | Local scaffold only |
| Graphed cron scheduling | `jobs.json` + Node Cron | Single host only; runtime test pending |
| Graphed database | PostgreSQL + existing Kysely migrator | Defined in Compose |
| Graphed logs | `docker compose --profile production logs` | Docker-native |
| Graphed secret injection | Local `.env` / Compose environment | Demo only; manage production secrets separately |
| Graphed warehouse query | `psql` against local Postgres; DuckDB for files | **Not** a data connector replacement |
| Graphed source sync | Meltano Open, per-source connector | Proposed, **not integrated** |
| Graphed LLM proxy | Ollama on local hardware | Proposed, **not integrated** |
| Graphed object storage | Local filesystem / S3-compatible storage | Proposed, **not integrated** |
| Graphed service authentication | Authenticated reverse proxy | Required before public exposure; **not integrated** |
| Graphed tickets | GitHub Issues | Manual equivalent only |

## Important non-equivalences

- **CLI replacement does not equal service migration.** SEO, Google Ads and
  outbound kits call Graphed Tools and/or hosted warehouse/SDK functions.
  Their `AGENT.md` files and `manifest.yaml` are still historical
  Graphed-specific instructions. Staging does not deploy them.
- Many standalone skills contain `graphed exec`, `graphed tools run`,
  `graphed deploy`, `@graphed-inc/sdk` or project-storage references.
  These skills are not verified as portable. Tesseract workflows may have
  additional independent tool/licensing requirements.
- Local LLM inference may be free of API charges, but requires compute and
  model-license review. Third-party advertising, enrichment, scraping,
  video-rendering and commercial email APIs may charge, even with free CLI.
- Docker Compose does not reproduce Graphed identity management, automatic
  deployments, a managed warehouse, jobs history, tool catalog or backups.
- The local scheduler skips overlapping runs but does not provide durable
  retries, persistent per-run history or exactly-once delivery.

## Acceptance gates for subsequent capability migrations

1. Identify service/API calls and paid dependencies per kit; preserve its
   observable intended outcomes and user-facing behavior.
2. Replace the service behind an explicit interface or free integration,
   without silently removing features.
3. Test locally with synthetic fixtures, then real read-only credentials
   when separately authorized. Establish outcome-level verification.
4. Check privacy, consent, rate limits, idempotency, auditability, API costs,
   authentication and state recovery before any publishing/sending/writes.
5. Only then label that skill or plugin as self-hosted.

## Safety of the base scaffold

New projects use local `marketing.local.json` and `jobs.json`; the
legacy `graphed.yaml` is deliberately *not* copied by `init`. Compose ports
bind to 127.0.0.1. This does **not** add authentication or TLS. The example
database credentials are local-development defaults and must not be used on
a public deployment. Never expose the dashboard or database directly.

## Tests

```bash
node --test tests/marketing.test.mjs
node scripts/marketing.mjs validate
```

No Graphed account or credentials should be needed for these tests.
Docker-backed build, migration, browser smoke tests and production readiness
remain unverified until run on a machine with Docker and package installation.
