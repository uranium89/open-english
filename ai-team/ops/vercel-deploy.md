# Runbook: Vercel deployment

Status as of 2026-12-01: **set up and deploying through Git integration.** No GitHub
secrets, no `vercel deploy` step in Actions. Push to `main` builds production; every PR
gets a preview URL.

## What exists

| Thing | Value |
|---|---|
| Project | `open-english` — `prj_VHIxQ1w8vNOsP2pT9moJaULiveDr` |
| Team | `uranium's projects` — `team_voTLOTfSJouYRnNL7KmkUWl9` |
| Git | `uranium89/open-english` connected; production branch `main` |
| Database | Neon Postgres, resource `open-english-db`, region `iad1`, free plan |
| Env vars | `DATABASE_URL` (+ unpooled), `NEXTAUTH_SECRET` — all environments |
| Build | `node scripts/vercel-build.mjs` (`vercel.json`) |

`vercel git connect` was already satisfied: the project was created from the repo.

## Why the build script exists

Vercel functions run on a read-only filesystem, so the SQLite file the app uses locally
cannot work there: it would be wiped per instance. The deployed app therefore talks to
Postgres.

There is exactly **one** Prisma schema (`prisma/schema.prisma`, SQLite) because local
dev and the 119 tests depend on it and no Postgres server runs on the dev machines.
`scripts/pg-schema.mjs` derives the Postgres copy at build time, so a second schema can
never drift from the first.

`scripts/vercel-build.mjs` then, in order:

1. writes `prisma/.pg/schema.prisma` with `provider = "postgresql"`;
2. copies `prisma/pg-migrations/` next to it;
3. `prisma generate` (Postgres client — this is what the deployed app bundles);
4. `prisma migrate deploy` against `DATABASE_URL_UNPOOLED` (DDL through a pooler is
   unreliable);
5. seeds **only when `VERCEL_ENV=production`** (idempotent upserts);
6. `next build`.

## Adding a schema change

Two migration sets exist on purpose:

- `prisma/migrations/` — SQLite, used by local dev and the integration tests;
- `prisma/pg-migrations/` — Postgres baseline for the deployed app.

A model change needs both. Regenerate the Postgres baseline from the single schema:

```bash
node scripts/pg-schema.mjs
npx prisma migrate diff --from-empty --to-schema-datamodel prisma/.pg/schema.prisma --script \
  > prisma/pg-migrations/20261201150000_init/migration.sql   # or a new dated folder
```

Then prove it, which is what CI does with a real `postgres:16`:

```bash
DATABASE_URL=postgresql://... node scripts/check-pg-migrations.mjs
```

The CI job `Postgres migrations` applies the baseline to a fresh Postgres and fails when
`prisma migrate diff --exit-code` is non-empty, i.e. the schema moved on without a
matching Postgres migration.

## Environment variables

Set through `vercel env add`, not GitHub secrets — Actions no longer deploys.

| Name | Environments | Notes |
|---|---|---|
| `DATABASE_URL` | all | injected by the Neon integration (pooled) |
| `DATABASE_URL_UNPOOLED` | all | used for migrations |
| `NEXTAUTH_SECRET` | all | generated with `openssl rand -hex 32`; never printed |
| `NEXTAUTH_URL` | not set | `trustHost: true` in `src/lib/auth.ts` makes Vercel's host work |

If auth redirects later point at the wrong host, add `NEXTAUTH_URL` per environment
rather than changing code.

## Known limitations

1. **Preview deployments share the production database.** Neon branching per preview is
   the fix; until then a preview that writes data writes to production data. Reads are
   safe, and the seed does not run on previews.
2. **No custom domain.** The `*.vercel.app` URL is what exists.
3. **Deploy protection.** If a preview URL asks for a Vercel login, that is deployment
   protection on the team, not a broken build.
4. **`prisma db push` is never used.** The deployed database is only changed by
   committed migrations, so history stays reproducible.

## Rollback

Vercel keeps every deployment immutable:

```bash
vercel ls open-english                 # find the previous production deployment
vercel promote <deployment-url>        # or use the dashboard's "Promote to Production"
```

Rolling back the **code** does not roll back the **database**. A destructive migration
needs its own forward fix; the baseline has no destructive statements yet.
