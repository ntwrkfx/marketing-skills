# __PROJECT_NAME__

A self-hosted marketing application: PostgreSQL, Kysely migrations, Next.js,
and scheduled npm jobs. It does not require Graphed CLI or a Graphed account.

## Get started (local)

Requires Node.js 20.12+ and Docker Engine with Compose.

```bash
docker compose up -d postgres
npm install
npm run db:migrate
npm run dev
# Dashboard: http://localhost:3000
```

The registry's \`marketing init\` script generates \`.env\` from \`env.example\`.
\`npm run db:reset\` deletes the local database volume; do not use on live data.

## Deploy to a self-hosted Docker machine

```bash
# Local-only / loopback until an authenticated reverse proxy is configured.
docker compose --profile production up -d --build
docker compose --profile production logs -f dashboard scheduler
docker compose --profile production ps
```

The production profile runs database migrations, Next.js, and the scheduler.
Both database and dashboard ports bind to 127.0.0.1. **There is no built-in
user authentication or TLS. Do not publicly expose the dashboard.** Configure
an authenticated reverse proxy, HTTPS, strong credentials and backups before
multi-user or internet-facing use. Update \`POSTGRES_PASSWORD\` and both
\`DATABASE_URL\` values together; keep secrets outside version control.

## Jobs

Scheduled jobs are defined in \`jobs.json\`. Each entry names an existing
\`job:*\` script from \`package.json\`, a cron expression, and an IANA timezone.
The self-hosted node-cron process runs one instance and prevents overlapping
runs for each job; it is not a durable, distributed exactly-once queue.

```bash
npm run job:example-daily
docker compose --profile jobs run --rm job npm run job:example-daily
```

To add a job, add its entrypoint, add its npm job script, then add its
schedule to \`jobs.json\`. Rebuild/restart the production profile.

## Add capability kits

Run the repository-local CLI **from the marketing-skills registry checkout**:

```bash
node scripts/marketing.mjs list
node scripts/marketing.mjs add seo --project /path/to/this/project
node scripts/marketing.mjs doctor --project /path/to/this/project
```

\`add\` **only stages reference files and the runbook** at
\`.marketing/kits/<name>\`. It does not integrate code or deploy a plugin.
Current channel plugins contain Graphed-hosted service calls and require
explicit migration; do not assume they work with the local stack. See the
registry's \`PORTABILITY.md\` for what is supported.

## Project structure

- \`packages/core\` — domain logic, Kysely schema and migrations
- \`packages/jobs\` — scheduled and manual entrypoints
- \`packages/dashboard\` — Next.js App Router dashboard
- \`jobs.json\` — local scheduler definitions
- \`docker-compose.yml\` — database, build, migration, dashboard and scheduler
- \`marketing.local.json\` — local project metadata
