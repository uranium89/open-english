// Proves the committed Postgres migrations apply to a real Postgres server and
// still match the Prisma schema. Runs in CI against a throwaway postgres:16.
//
// The repo ships SQLite migrations for local dev and a separate Postgres
// baseline for Vercel; without this check the baseline would silently drift the
// first time someone adds a migration for dev only.
import { execFileSync } from "node:child_process";
import { writePostgresSchema, outSchema } from "./pg-schema.mjs";

const url = process.env.DATABASE_URL;
if (!url || !/^postgres(ql)?:\/\//.test(url)) {
  throw new Error("Set DATABASE_URL to a Postgres server, e.g. the CI service.");
}

const env = { ...process.env, DATABASE_URL: url };
const run = (args) =>
  execFileSync("npx", ["prisma", ...args], { stdio: "inherit", env });

writePostgresSchema();

run(["migrate", "deploy", "--schema", outSchema]);

try {
  // Empty diff means the migrated database is exactly what the schema says.
  run([
    "migrate",
    "diff",
    "--from-url",
    url,
    "--to-schema-datamodel",
    outSchema,
    "--exit-code",
  ]);
} catch (error) {
  if (error.status === 2) {
    console.error(
      "Prisma schema has changes with no matching Postgres migration. " +
        "Regenerate prisma/pg-migrations from prisma/schema.prisma.",
    );
  }
  throw error;
}

console.log("Postgres migrations apply and match the schema.");
