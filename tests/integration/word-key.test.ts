// @vitest-environment node
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { loadSeed, seedDatabase, validateSeed } from "../../prisma/seed";
import { createTestDatabase, runSeed } from "./test-db";

/**
 * S-010 AC 1 & 5 — identity is the key, not the term.
 *
 * Before this story the seed matched words by (lessonId, term), so correcting
 * a typo deleted the row and cascaded the learner's WordProgress. This test
 * edits the term while keeping the key and asserts the id and progress survive.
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

describe("word identity", () => {
  it("keeps the id and WordProgress when a term is corrected", async () => {
    const lesson = await prisma.lesson.findUniqueOrThrow({
      where: { slug: "a1-greetings-and-introductions" },
      include: { words: { orderBy: { order: "asc" } } },
    });
    const original = lesson.words[0];

    const user = await prisma.user.create({
      data: { email: `rename-${Date.now()}@test.local`, passwordHash: "x" },
    });
    await prisma.wordProgress.create({
      data: { userId: user.id, wordId: original.id },
    });

    const seed = structuredClone(loadSeed());
    const seedLesson = seed.lessons.find(
      (candidate) => candidate.slug === lesson.slug,
    );
    const seedWord = seedLesson?.words.find(
      (candidate) => candidate.key === original.key,
    );
    expect(seedWord).toBeDefined();
    seedWord!.term = `${original.term} (corrected)`;
    seedWord!.meaning = "a corrected meaning";

    await seedDatabase(prisma, seed);

    const after = await prisma.word.findUniqueOrThrow({
      where: { id: original.id },
    });
    expect(after.term).toBe(`${original.term} (corrected)`);
    expect(after.meaning).toBe("a corrected meaning");
    expect(after.key).toBe(original.key);

    const progress = await prisma.wordProgress.findMany({
      where: { userId: user.id },
      select: { wordId: true },
    });
    expect(progress).toEqual([{ wordId: original.id }]);
  });

  it("rejects a seed word with no key instead of inventing one", () => {
    const seed = structuredClone(loadSeed());
    delete (seed.lessons[0].words[0] as { key?: string }).key;

    expect(() => validateSeed(seed, "test seed")).toThrow(/missing a key/);
  });

  it("rejects two words that share a key in one lesson", () => {
    const seed = structuredClone(loadSeed());
    seed.lessons[0].words[1].key = seed.lessons[0].words[0].key;

    expect(() => validateSeed(seed, "test seed")).toThrow(/uses key .* twice/);
  });
});
