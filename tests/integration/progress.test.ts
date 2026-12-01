// @vitest-environment node
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createTestDatabase } from "./test-db";

const database = createTestDatabase();
let prisma: PrismaClient;
let progress: typeof import("@/server/lessons/progress");

type Fixture = {
  lessonId: string;
  wordIds: string[];
  userA: string;
  userB: string;
};

async function seedFixture(): Promise<Fixture> {
  const lesson = await prisma.lesson.create({
    data: {
      slug: `test-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      title: "Test lesson",
      level: "A1",
      order: 1,
      words: {
        create: [
          { key: "alpha", term: "alpha", meaning: "first", example: "Alpha is first.", order: 1 },
          { key: "beta", term: "beta", meaning: "second", example: null, order: 2 },
          { key: "gamma", term: "gamma", meaning: "third", example: "Gamma is third.", order: 3 },
        ],
      },
    },
    include: { words: { orderBy: { order: "asc" } } },
  });

  const userA = await prisma.user.create({
    data: { email: `a-${Date.now()}-${Math.random()}@test.local`, passwordHash: "x" },
  });
  const userB = await prisma.user.create({
    data: { email: `b-${Date.now()}-${Math.random()}@test.local`, passwordHash: "x" },
  });

  return {
    lessonId: lesson.id,
    wordIds: lesson.words.map((word) => word.id),
    userA: userA.id,
    userB: userB.id,
  };
}

beforeAll(async () => {
  process.env.DATABASE_URL = database.url;
  delete (globalThis as { prisma?: unknown }).prisma;

  prisma = new PrismaClient({ datasources: { db: { url: database.url } } });
  progress = await import("@/server/lessons/progress");
});

afterAll(async () => {
  await prisma.$disconnect();
  database.cleanup();
});

describe("setWordLearned", () => {
  it("marks a word and reports the count", async () => {
    const { lessonId, wordIds, userA } = await seedFixture();

    const snapshot = await progress.setWordLearned({
      userId: userA,
      wordId: wordIds[0],
      learned: true,
    });

    expect(snapshot).toMatchObject({
      learnedCount: 1,
      totalCount: 3,
      completed: false,
    });
    expect(
      await prisma.wordProgress.count({ where: { userId: userA } }),
    ).toBe(1);

    const view = await progress.getLessonForUser(userA, (
      await prisma.lesson.findUniqueOrThrow({ where: { id: lessonId } })
    ).slug);
    expect(view?.words.find((word) => word.id === wordIds[0])?.learned).toBe(true);
  });

  it("is idempotent: marking twice keeps one row and bumps updatedAt", async () => {
    const { wordIds, userA } = await seedFixture();

    await progress.setWordLearned({ userId: userA, wordId: wordIds[0], learned: true });
    const first = await prisma.wordProgress.findFirstOrThrow({
      where: { userId: userA, wordId: wordIds[0] },
    });

    await new Promise((resolve) => setTimeout(resolve, 10));
    const second = await progress.setWordLearned({
      userId: userA,
      wordId: wordIds[0],
      learned: true,
    });

    const rows = await prisma.wordProgress.findMany({
      where: { userId: userA, wordId: wordIds[0] },
    });
    expect(rows).toHaveLength(1);
    expect(second.learnedCount).toBe(1);
    expect(rows[0].updatedAt.getTime()).toBeGreaterThan(first.updatedAt.getTime());
  });

  it("unmarks a word and removes it from the count", async () => {
    const { wordIds, userA } = await seedFixture();

    await progress.setWordLearned({ userId: userA, wordId: wordIds[0], learned: true });
    const snapshot = await progress.setWordLearned({
      userId: userA,
      wordId: wordIds[0],
      learned: false,
    });

    expect(snapshot.learnedCount).toBe(0);
    expect(
      await prisma.wordProgress.count({ where: { userId: userA } }),
    ).toBe(0);
  });

  it("records completion exactly once, when the last word is marked", async () => {
    const { lessonId, wordIds, userA } = await seedFixture();

    let snapshot = await progress.setWordLearned({ userId: userA, wordId: wordIds[0], learned: true });
    expect(snapshot.completed).toBe(false);
    snapshot = await progress.setWordLearned({ userId: userA, wordId: wordIds[1], learned: true });
    expect(snapshot.completed).toBe(false);
    snapshot = await progress.setWordLearned({ userId: userA, wordId: wordIds[2], learned: true });
    expect(snapshot.completed).toBe(true);

    const rows = await prisma.lessonCompletion.findMany({
      where: { userId: userA, lessonId },
    });
    expect(rows).toHaveLength(1);
    const completedAt = rows[0].completedAt;

    // Toggling again must not mint a second completion or move the timestamp.
    await new Promise((resolve) => setTimeout(resolve, 10));
    await progress.setWordLearned({ userId: userA, wordId: wordIds[2], learned: true });
    const after = await prisma.lessonCompletion.findMany({
      where: { userId: userA, lessonId },
    });
    expect(after).toHaveLength(1);
    expect(after[0].completedAt.getTime()).toBe(completedAt.getTime());
  });

  it("keeps completion sticky when a word is unmarked", async () => {
    const { wordIds, userA } = await seedFixture();

    for (const wordId of wordIds) {
      await progress.setWordLearned({ userId: userA, wordId, learned: true });
    }
    const snapshot = await progress.setWordLearned({
      userId: userA,
      wordId: wordIds[0],
      learned: false,
    });

    expect(snapshot.learnedCount).toBe(2);
    expect(snapshot.completed).toBe(true);
  });

  it("rejects a word that does not exist", async () => {
    const { userA } = await seedFixture();

    await expect(
      progress.setWordLearned({ userId: userA, wordId: "not-a-word", learned: true }),
    ).rejects.toBeInstanceOf(progress.UnknownWordError);
  });
});

describe("authorisation", () => {
  it("does not show user B's progress to user A", async () => {
    const { wordIds, userA, userB } = await seedFixture();
    const lesson = await prisma.lesson.findFirstOrThrow({
      where: { id: (await prisma.word.findUniqueOrThrow({ where: { id: wordIds[0] } })).lessonId },
    });

    await progress.setWordLearned({ userId: userB, wordId: wordIds[0], learned: true });

    const viewA = await progress.getLessonForUser(userA, lesson.slug);
    const viewB = await progress.getLessonForUser(userB, lesson.slug);

    expect(viewA?.learnedCount).toBe(0);
    expect(viewA?.words.every((word) => !word.learned)).toBe(true);
    expect(viewB?.learnedCount).toBe(1);
    expect(viewB?.completed).toBe(false);
  });

  it("unmarking as user A leaves user B's row untouched", async () => {
    const { wordIds, userA, userB } = await seedFixture();

    await progress.setWordLearned({ userId: userA, wordId: wordIds[0], learned: true });
    await progress.setWordLearned({ userId: userB, wordId: wordIds[0], learned: true });

    await progress.setWordLearned({ userId: userA, wordId: wordIds[0], learned: false });

    expect(
      await prisma.wordProgress.count({ where: { userId: userB, wordId: wordIds[0] } }),
    ).toBe(1);
  });

  it("cannot complete a lesson on another user's behalf", async () => {
    const { lessonId, wordIds, userA, userB } = await seedFixture();

    for (const wordId of wordIds) {
      await progress.setWordLearned({ userId: userA, wordId, learned: true });
    }

    const completionA = await prisma.lessonCompletion.findMany({
      where: { userId: userA, lessonId },
    });
    const completionB = await prisma.lessonCompletion.findMany({
      where: { userId: userB, lessonId },
    });

    expect(completionA).toHaveLength(1);
    expect(completionB).toHaveLength(0);
  });

  it("returns null for a lesson that does not exist", async () => {
    const { userA } = await seedFixture();
    expect(await progress.getLessonForUser(userA, "no-such-lesson")).toBeNull();
  });
});
