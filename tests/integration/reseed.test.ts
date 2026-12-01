// @vitest-environment node
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createTestDatabase, runSeed } from "./test-db";

/**
 * S-004 AC 8 — reseeding must not destroy progress.
 *
 * Before this story the seed did `deleteMany` + `createMany`, so every run
 * minted new `word.id` values. These tests run the real seed script twice
 * against a real database and assert the ids and the progress rows survive.
 */

const database = createTestDatabase();
let prisma: PrismaClient;
let lessonId: string;
let userId: string;
let originalWords: { id: string; term: string }[];

beforeAll(async () => {
  prisma = new PrismaClient({ datasources: { db: { url: database.url } } });

  runSeed(database.url);

  const lesson = await prisma.lesson.findUniqueOrThrow({
    where: { slug: "a1-greetings-and-introductions" },
    include: { words: { orderBy: { order: "asc" } } },
  });
  lessonId = lesson.id;
  originalWords = lesson.words.map(({ id, term }) => ({ id, term }));

  const user = await prisma.user.create({
    data: { email: "reseed@test.local", passwordHash: "x" },
  });
  userId = user.id;

  await prisma.wordProgress.createMany({
    data: originalWords.slice(0, 2).map((word) => ({
      userId,
      wordId: word.id,
    })),
  });
});

afterAll(async () => {
  await prisma.$disconnect();
  database.cleanup();
});

describe("reseed preserves progress (AC 8)", () => {
  it("keeps every word id and the progress rows across a reseed", async () => {
    const before = await prisma.wordProgress.findMany({
      where: { userId },
      select: { wordId: true },
      orderBy: { wordId: "asc" },
    });
    expect(before).toHaveLength(2);

    runSeed(database.url);

    const wordsAfter = await prisma.word.findMany({
      where: { lessonId },
      select: { id: true, term: true },
      orderBy: { order: "asc" },
    });

    expect(wordsAfter).toEqual(originalWords);

    const after = await prisma.wordProgress.findMany({
      where: { userId },
      select: { wordId: true },
      orderBy: { wordId: "asc" },
    });
    expect(after).toEqual(before);
  });

  it("does not double the counts after a reseed", async () => {
    runSeed(database.url);
    runSeed(database.url);

    const [words, progress] = await Promise.all([
      prisma.word.count({ where: { lessonId } }),
      prisma.wordProgress.count({ where: { userId } }),
    ]);

    expect(words).toBe(originalWords.length);
    expect(progress).toBe(2);
  });

  it("deletes only words that disappeared from the seed file", async () => {
    const stale = await prisma.word.create({
      data: {
        lessonId,
        key: "stale-only-in-database",
        term: "stale-only-in-database",
        meaning: "not in the seed file",
        order: 99,
      },
    });
    await prisma.wordProgress.create({
      data: { userId, wordId: stale.id },
    });

    runSeed(database.url);

    expect(
      await prisma.word.findUnique({ where: { id: stale.id } }),
    ).toBeNull();
    // The stale word's progress cascades away; the real words keep theirs.
    const remaining = await prisma.wordProgress.findMany({
      where: { userId },
      select: { wordId: true },
    });
    expect(remaining).toHaveLength(2);
    expect(
      remaining.every((row) => originalWords.some((word) => word.id === row.wordId)),
    ).toBe(true);
  });
});
