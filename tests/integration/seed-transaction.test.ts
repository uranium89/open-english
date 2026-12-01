// @vitest-environment node
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { loadSeed, seedDatabase, type SeedWord } from "../../prisma/seed";
import { createTestDatabase, runSeed } from "./test-db";

/**
 * S-011 AC 5 — a failure mid-file leaves the database exactly as it was.
 *
 * The seed is one transaction, so the first lesson's writes are rolled back
 * when a later lesson fails. Before S-011 they were already committed.
 */

const database = createTestDatabase();
let prisma: PrismaClient;

beforeAll(() => {
  prisma = new PrismaClient({ datasources: { db: { url: database.url } } });
  runSeed(database.url);
});

afterAll(async () => {
  await prisma.$disconnect();
  database.cleanup();
});

describe("seed transaction", () => {
  it("rolls back earlier lessons when a later write fails", async () => {
    const lesson = await prisma.lesson.findUniqueOrThrow({
      where: { slug: "a1-greetings-and-introductions" },
      include: { words: { orderBy: { order: "asc" } } },
    });
    const original = lesson.words[0];
    const user = await prisma.user.create({
      data: { email: `tx-${Date.now()}@test.local`, passwordHash: "x" },
    });
    await prisma.wordProgress.create({
      data: { userId: user.id, wordId: original.id },
    });

    const wordsBefore = await prisma.word.count();
    const secondLessonBefore = await prisma.lesson.findUniqueOrThrow({
      where: { slug: "a1-numbers-and-days" },
      select: { title: true },
    });

    const seed = structuredClone(loadSeed());
    // A write that would succeed if the transaction did not roll back.
    seed.lessons[0].words[0].term = "hello, corrected";
    seed.lessons[1].title = "This title must not survive";
    // A write that fails: meaning is required by the schema.
    (seed.lessons[1].words[0] as SeedWord).meaning =
      null as unknown as string;

    await expect(seedDatabase(prisma, seed)).rejects.toThrow();

    const after = await prisma.word.findUniqueOrThrow({
      where: { id: original.id },
    });
    expect(after.term).toBe(original.term);
    expect(await prisma.word.count()).toBe(wordsBefore);
    expect(
      await prisma.wordProgress.count({ where: { userId: user.id } }),
    ).toBe(1);

    const secondLessonAfter = await prisma.lesson.findUniqueOrThrow({
      where: { slug: "a1-numbers-and-days" },
      select: { title: true },
    });
    expect(secondLessonAfter.title).toBe(secondLessonBefore.title);
  });
});
