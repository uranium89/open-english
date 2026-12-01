// @vitest-environment node
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

/**
 * S-010 AC 2 — the migration backfills a key for every existing word without
 * touching WordProgress.
 *
 * This applies the migrations that existed before S-010, inserts a row shaped
 * like production data, then applies the new migration exactly as
 * `prisma migrate deploy` would. The assertion is on real rows, not SQL text.
 */

const KEY_MIGRATION = "20261201160000_add_word_key";
const dir = mkdtempSync(join(tmpdir(), "word-key-migration-"));
const url = `file:${join(dir, "legacy.db")}`;
let prisma: PrismaClient;

function applySql(name: string, sql: string) {
  const file = join(dir, `${name}.sql`);
  writeFileSync(file, sql);
  execFileSync(
    "npx",
    ["prisma", "db", "execute", "--file", file, "--url", url],
    { cwd: process.cwd(), stdio: "pipe" },
  );
}

beforeAll(() => {
  const migrationsDir = join(process.cwd(), "prisma/migrations");
  const names = readdirSync(migrationsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  const legacy = names.filter((name) => name !== KEY_MIGRATION);
  applySql(
    "legacy-migrations",
    legacy
      .map((name) => readFileSync(join(migrationsDir, name, "migration.sql"), "utf8"))
      .join("\n"),
  );

  applySql(
    "legacy-rows",
    `
    INSERT INTO "User" ("id", "email", "passwordHash", "createdAt", "updatedAt")
    VALUES ('u1', 'legacy@test.local', 'x', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
    INSERT INTO "Lesson" ("id", "slug", "title", "level", "description", "order")
    VALUES ('l1', 'legacy-lesson', 'Legacy lesson', 'A1', NULL, 1);
    INSERT INTO "Word" ("id", "lessonId", "term", "meaning", "example", "order")
    VALUES
      ('w1', 'l1', 'thank you', 'a polite phrase', NULL, 1),
      ('w2', 'l1', 'nice to meet you', 'a greeting', NULL, 2);
    INSERT INTO "WordProgress" ("id", "userId", "wordId", "learnedAt", "updatedAt")
    VALUES ('p1', 'u1', 'w1', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
    `,
  );

  applySql(
    "key-migration",
    readFileSync(join(migrationsDir, KEY_MIGRATION, "migration.sql"), "utf8"),
  );

  prisma = new PrismaClient({ datasources: { db: { url } } });
});

afterAll(async () => {
  await prisma.$disconnect();
  rmSync(dir, { recursive: true, force: true });
});

describe("S-010 key migration", () => {
  it("backfills keys from terms for existing rows", async () => {
    const words = await prisma.word.findMany({
      where: { lessonId: "l1" },
      orderBy: { order: "asc" },
      select: { id: true, key: true, term: true },
    });

    expect(words).toEqual([
      { id: "w1", key: "thank-you", term: "thank you" },
      { id: "w2", key: "nice-to-meet-you", term: "nice to meet you" },
    ]);
  });

  it("keeps the existing WordProgress row on the same word", async () => {
    const progress = await prisma.wordProgress.findMany({
      where: { userId: "u1" },
      select: { wordId: true },
    });

    expect(progress).toEqual([{ wordId: "w1" }]);
    expect(await prisma.word.count()).toBe(2);
  });

  it("enforces key uniqueness per lesson, not term uniqueness", async () => {
    // Two different keys may share a display term; the old (lessonId, term)
    // constraint would have rejected this.
    await expect(
      prisma.word.create({
        data: {
          id: "w3",
          lessonId: "l1",
          key: "thank-you-formal",
          term: "thank you",
          meaning: "the same display term",
        },
      }),
    ).resolves.toBeTruthy();

    await expect(
      prisma.word.create({
        data: {
          id: "w4",
          lessonId: "l1",
          key: "thank-you",
          term: "a duplicate key",
          meaning: "must fail",
        },
      }),
    ).rejects.toThrow();
  });
});
