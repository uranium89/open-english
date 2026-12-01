// Vercel build: Postgres client, migrations, seed, then `next build`.
//
// The repo's default schema is SQLite for local dev and tests. Vercel has a
// read-only filesystem, so the deployed app must talk to a real Postgres. This
// script derives the Postgres schema from the single source schema, applies the
// committed Postgres baseline, generates the client and builds.
import { execFileSync } from "node:child_process";
import { writePostgresSchema, outSchema } from "./pg-schema.mjs";

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url || !/^postgres(ql)?:\/\//.test(url)) {
  throw new Error(
    "No Postgres DATABASE_URL. Connect a Postgres database to this Vercel project " +
      "(vercel integration add neon) before deploying.",
  );
}

// Migrations must run against the unpooled endpoint; DDL through a connection
// pooler is flaky.
const env = { ...process.env, DATABASE_URL: url };

function run(cmd, args) {
  execFileSync(cmd, args, { stdio: "inherit", env });
}

writePostgresSchema();

// Generate before migrating so the seed can use the client below.
run("npx", ["prisma", "generate", "--schema", outSchema]);
run("npx", ["prisma", "migrate", "deploy", "--schema", outSchema]);

// Seed content into the production database. Idempotent upserts, so repeated
// deploys are safe; previews share the database and skip the write.
if (process.env.VERCEL_ENV === "production") {
  run("node", [
    "--disable-warning=MODULE_TYPELESS_PACKAGE_JSON",
    "--experimental-strip-types",
    "prisma/seed.ts",
  ]);
}

run("npx", ["next", "build"]);
