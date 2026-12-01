# Runbook: Vercel deployment

Status as of 2026-12-01: **two environments, both deploying through Git integration.**
No GitHub secrets, no `vercel deploy` step in Actions.

| Environment | URL | Project | Database | Who can open it |
|---|---|---|---|---|
| Production | https://open-english-nu.vercel.app | `open-english` | Neon `open-english-db` | anyone |
| Dev / staging | https://open-english-dev.vercel.app | `open-english-dev` | Neon `open-english-dev-db` | anyone |

Both projects track `main`: a merge builds production in both, each against its own
database.

## Why the dev environment is a second project

Vercel Authentication (the login wall that blocks preview URLs) is a per-project
setting, and on the Hobby plan it cannot be relaxed. There is no way to make one
project's previews public while keeping its production deployment protected. Two
projects give each side its own setting:

- **`open-english`** — deployment protection stays as it was. Preview URLs still ask for
  a Vercel login; production is public.
- **`open-english-dev`** — protection is not enabled. A *production* deployment of a
  project without protection is public, so the dev URL opens signed out, with no Vercel
  account, no password and no bypass secret. That is the whole access mechanism: **the
  URL is public**.

Cost: nothing. Hobby allows unlimited projects; Neon's free plan covers the second
database (0.5 GB, autosuspend) and we are far below it.

Do not turn on Deployment Protection for `open-english-dev`: that is the one setting
that would break the team's access.

## Dev environment

### Deploys

Pushes to `main` build the dev project's production deployment automatically, the same
Git hook as production. Observed timing: ~1 minute cold, ~25 seconds warm. Nothing to
run by hand.

The dev project also builds every PR as a preview, which is SSO-locked like every other
preview — ignore those, the stable URL is the one above.

### Database

`open-english-dev-db` is a **separate Neon project**, created through the Marketplace and
connected only to `open-english-dev`. It is not a schema inside production and not a Neon
branch of it: a query on each server returns a different Postgres cluster identity.

The build runs the same migrations and seed as production, so the dev app serves the same
8 sample lessons / 64 words.

Nothing on dev can reach production data, and nothing on production can reach dev data.

### Reset it to a clean state

Anyone may test on dev; to undo a mess (test accounts, marked words, half-finished
content), wipe and reseed the dev database only:

```bash
# 1. Pull the dev connection string (the file is gitignored)
cd <repo>
vercel link --yes --project open-english-dev
vercel env pull .env.dev --yes

# 2. Reset — the passphrase is a second step so production is never one typo away
set -a; . ./.env.dev; set +a
DATABASE_URL_UNPOOLED="$DATABASE_URL_UNPOOLED" ALLOW_RESET=open-english-dev \
  node scripts/reset-dev-db.mjs
```

The script drops every table, re-applies the Postgres migrations, reseeds, and prints the
row counts. It refuses to run unless `ALLOW_RESET=open-english-dev` is set, and prints the
host it is about to erase. Afterwards, re-link the repo to `open-english` if you need the
production project again (`vercel link --yes --project open-english`).

### Adding an environment variable

Variables are per project, so a variable the app needs must be added to **both**:

```bash
vercel link --yes --project open-english-dev
vercel env add MY_VAR production          # and preview/development
```

Then redeploy: the next merge to `main` picks it up, or force one immediately with
`vercel --prod` from a clean checkout of `main`. Values never go in the repo; `.env*` is
gitignored and the runbook lists names only.

## Production project

| Thing | Value |
|---|---|
| Project | `open-english` — `prj_VHIxQ1w8vNOsP2pT9moJaULiveDr` |
| Dev project | `open-english-dev` — `prj_7oVqB28Hyzpp4H9njj3EubbYupcF` |
| Team | `uranium's projects` — `team_voTLOTfSJouYRnNL7KmkUWl9` |
| Git | `uranium89/open-english` connected to both; production branch `main` |
| Region | `iad1` |
| Plan | Hobby (free) |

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
  > prisma/pg-migrations/<timestamp>_<name>/migration.sql
```

Then prove it, which is what CI does with a real `postgres:16`:

```bash
DATABASE_URL=postgresql://... node scripts/check-pg-migrations.mjs
```

The CI job `Postgres migrations` applies the baseline to a fresh Postgres and fails when
`prisma migrate diff --exit-code` is non-empty, i.e. the schema moved on without a
matching Postgres migration.

## Environment variables

Set through `vercel env add`, not GitHub secrets — Actions does not deploy.

| Name | Environments | Notes |
|---|---|---|
| `DATABASE_URL` | all | injected by the Neon integration (pooled) |
| `DATABASE_URL_UNPOOLED` | all | used for migrations |
| `NEXTAUTH_SECRET` | all | generated with `openssl rand -hex 32`; never printed |
| `NEXTAUTH_URL` | not set | `trustHost: true` in `src/lib/auth.ts` makes Vercel's host work |

`NEXTAUTH_SECRET` differs between the projects on purpose: a session issued by dev cannot
be replayed against production.

## Known limitations

1. **Preview deployments are still SSO-locked in both projects.** They also point at their
   project's database — production previews at the production database. Use the dev URL
   for anything that writes.
2. **Dev mirrors `main` exactly.** A broken `main` breaks dev too; there is no rollback
   pin, because the point is to see what just merged.
3. **No custom domain.** `*.vercel.app` is what exists.
4. **Neon free plan**: 0.5 GB storage and autosuspend. The first request after idle can
   take about a second while the database wakes.
5. **Both projects build every PR**, which doubles the build minutes (Hobby includes a
   monthly allowance). The duplicate preview is SSO-locked and can be ignored.
6. **`prisma db push` is never used.** The deployed database is only changed by
   committed migrations, so history stays reproducible.

## Rollback

Vercel keeps every deployment immutable:

```bash
vercel ls open-english                 # find the previous production deployment
vercel promote <deployment-url>        # or use the dashboard's "Promote to Production"
```

Rolling back the **code** does not roll back the **database**. A destructive migration
needs its own forward fix; the baseline has no destructive statements yet.
