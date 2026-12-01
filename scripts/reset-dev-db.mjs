// Reset the dev database to a clean, seeded state.
//
// Drops every table in the target database, re-applies the Postgres
// migrations, and reseeds the shipped sample content. Anyone who tested on the
// dev environment loses their account and progress — that is the point.
//
// Usage (get the URL from `vercel env pull` with the open-english-dev project
// linked; never commit it):
//
//   DATABASE_URL_UNPOOLED='<dev url>' ALLOW_RESET=open-english-dev \
//     node scripts/reset-dev-db.mjs
//
// The ALLOW_RESET passphrase is a deliberate second step: running this with the
// production URL by accident must not be one careless shell command away.
import { execFileSync } from "node:child_process";
import { writePostgresSchema, outSchema } from "./pg-schema.mjs";

const PASSPHRASE = "open-english-dev";

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url || !/^postgres(ql)?:\/\//.test(url)) {
  throw new Error("Set DATABASE_URL_UNPOOLED (or DATABASE_URL) to the dev Postgres URL.");
}

if (process.env.ALLOW_RESET !== PASSPHRASE) {
  const host = new URL(url).hostname;
  throw new Error(
    `Refusing to wipe ${host}.\n` +
      `This is meant for the dev database only. If that is the dev database, re-run with ` +
      `ALLOW_RESET=${PASSPHRASE}.`,
  );
}

const env = { ...process.env, DATABASE_URL: url };
const run = (cmd, args) => execFileSync(cmd, args, { stdio: "inherit", env });

writePostgresSchema();
console.log(`Resetting database at ${new URL(url).hostname} (${new URL(url).pathname.slice(1)})`);

// The seed runs through @prisma/client, so the Postgres client must exist.
run("npx", ["prisma", "generate", "--schema", outSchema]);
// --skip-seed: the reset would otherwise run the seed with a stale client.
run("npx", ["prisma", "migrate", "reset", "--force", "--skip-seed", "--schema", outSchema]);
run("node", [
  "--disable-warning=MODULE_TYPELESS_PACKAGE_JSON",
  "--experimental-strip-types",
  "prisma/seed.ts",
]);

const { PrismaClient } = await import("@prisma/client");
const prisma = new PrismaClient({ datasourceUrl: url });
const [users, lessons, words] = await Promise.all([
  prisma.user.count(),
  prisma.lesson.count(),
  prisma.word.count(),
]);
await prisma.$disconnect();

console.log(`Clean: ${users} users, ${lessons} lessons, ${words} words.`);
