// Derives the Postgres Prisma schema from the single SQLite schema.
//
// Local dev and the integration tests keep using SQLite (fast, no server), so
// `prisma/schema.prisma` stays the one source of truth. Vercel cannot run
// SQLite (the function filesystem is read-only), so the deploy path needs a
// Postgres datasource. Instead of committing a second schema that silently
// drifts, the Postgres copy is generated from the source on every build.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const SQLITE_PROVIDER = 'provider = "sqlite"';
const PG_PROVIDER = 'provider = "postgresql"';

export const root = process.cwd();
export const outDir = join(root, "prisma/.pg");
export const outSchema = join(outDir, "schema.prisma");
export const outMigrations = join(outDir, "migrations");

/** Writes `prisma/.pg/schema.prisma` (Postgres) and copies the baseline migrations. */
export function writePostgresSchema({ migrations = true } = {}) {
  const source = readFileSync(join(root, "prisma/schema.prisma"), "utf8");
  if (!source.includes(SQLITE_PROVIDER)) {
    throw new Error(
      `prisma/schema.prisma no longer declares ${SQLITE_PROVIDER}; update scripts/pg-schema.mjs before deploying.`,
    );
  }

  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  writeFileSync(outSchema, source.replace(SQLITE_PROVIDER, PG_PROVIDER));

  if (migrations) {
    // Prisma looks for `migrations/` next to the schema file.
    cpSync(join(root, "prisma/pg-migrations"), outMigrations, { recursive: true });
  }

  return outSchema;
}

// Allow `node scripts/pg-schema.mjs` for local inspection.
if (import.meta.url === `file://${process.argv[1]}`) {
  writePostgresSchema();
  console.log(`wrote ${outSchema}`);
}
