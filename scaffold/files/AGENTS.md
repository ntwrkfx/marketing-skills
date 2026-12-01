# Agent instructions — portable marketing scaffold

This project uses free local tools. **Do not call Graphed CLI or assume a
Graphed account, token, warehouse, storage, hosting or tool proxy exists.**

## Local workflow

- \`docker compose up -d postgres\` starts the local database.
- \`npm install && npm run db:migrate\` installs packages and applies Kysely
  migrations. \`npm run dev\` starts the dashboard.
- \`docker compose --profile production up -d --build\` runs a loopback-only
  dashboard and scheduler. Inspect \`docker compose logs\`.
- \`docker compose --profile jobs run --rm job npm run job:<name>\` runs a job.
- Never use \`npm run db:reset\` without explicit authorization: it removes data.

## Design rules

- Single npm workspace. The core database types live in
  \`packages/core/src/db/types.ts\`. Add numbered TypeScript Kysely
  migrations under \`packages/core/src/migrations/\`; never rewrite applied
  migrations. Jobs live in \`packages/jobs/src/\`.
- Declare job entrypoints as npm \`job:*\` scripts, and schedules in
  \`jobs.json\` (cron + explicit timezone). Only the one scheduler service
  should run in the default deployment.
- Use \`envSlice()\` in \`packages/core/src/config.ts\` for validated env.
  Keep secrets in \`.env\` or the deployment's secret manager, never source.
- Dashboard routes use the shared \`@app/core\` database client.
  Use existing shadcn/ui components before adding new UI code.
- Bind web/database services only to loopback by default. Internet exposure
  requires separate TLS, authentication, secret management and backups.
- Do not send emails, change ad budgets, publish articles or make paid API
  requests without separate authorization. Default to draft/read-only.

## Capability kits

\`node scripts/marketing.mjs add <name> --project <path>\` stages a kit from
the marketing-skills registry. Read its \`AGENT.md\`, then integrate manually.
The historical kits are **not ported just because the local scaffold works**:
their Graphed Tools, warehouse, object storage and cloud SDK calls require
replacement and tests. See registry \`PORTABILITY.md\`. Never silently run
legacy Graphed CLI instructions on a local project.
