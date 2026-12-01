import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * A throwaway SQLite database with every migration applied.
 *
 * Integration tests run against a real database because the behaviour they
 * cover (unique constraints, upserts, cascade deletes, seed identity) does not
 * exist in a mock. `prisma migrate deploy` is the same command the deployment
 * uses, so the tests also prove the migrations apply to an empty database.
 */
export function createTestDatabase() {
  const dir = mkdtempSync(join(tmpdir(), "open-english-test-"));
  const path = join(dir, "test.db");
  const url = `file:${path}`;

  execFileSync("npx", ["prisma", "migrate", "deploy"], {
    cwd: process.cwd(),
    env: { ...process.env, DATABASE_URL: url },
    stdio: "pipe",
  });

  return {
    url,
    path,
    cleanup() {
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

/** Runs the real seed script against a given database URL. */
export function runSeed(url: string): string {
  return execFileSync(
    "node",
    [
      "--disable-warning=MODULE_TYPELESS_PACKAGE_JSON",
      "--experimental-strip-types",
      "prisma/seed.ts",
    ],
    {
      cwd: process.cwd(),
      env: { ...process.env, DATABASE_URL: url },
      encoding: "utf8",
    },
  );
}
