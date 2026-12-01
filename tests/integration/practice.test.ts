// @vitest-environment node
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createTestDatabase } from "./test-db";

const database = createTestDatabase();
let prisma: PrismaClient;
let practice: typeof import("@/server/practice/practice");

let lessonId: string;
let otherLessonId: string;
let wordIds: string[];
let userA: string;
let userB: string;

async function makeUser(label: string) {
  const user = await prisma.user.create({
    data: { email: `${label}-${Date.now()}-${Math.random()}@test.local`, passwordHash: "x" },
  });
  return user.id;
}

beforeAll(async () => {
  process.env.DATABASE_URL = database.url;
  delete (globalThis as { prisma?: unknown }).prisma;

  prisma = new PrismaClient({ datasources: { db: { url: database.url } } });
  practice = await import("@/server/practice/practice");

  const lesson = await prisma.lesson.create({
    data: {
      slug: "practice-test",
      title: "Practice test",
      level: "A1",
      words: {
        create: [
          { key: "one", term: "one", meaning: "first number", order: 1 },
          { key: "two", term: "two", meaning: "second number", order: 2 },
          { key: "three", term: "three", meaning: "third number", order: 3 },
          { key: "four", term: "four", meaning: "fourth number", order: 4 },
          { key: "five", term: "five", meaning: "fifth number", order: 5 },
        ],
      },
    },
    include: { words: { orderBy: { order: "asc" } } },
  });
  lessonId = lesson.id;
  wordIds = lesson.words.map((word) => word.id);

  const other = await prisma.lesson.create({
    data: {
      slug: "practice-other",
      title: "Other practice test",
      level: "A1",
      words: {
        create: [{ key: "six", term: "six", meaning: "sixth number", order: 1 }],
      },
    },
  });
  otherLessonId = other.id;

  userA = await makeUser("practice-a");
  userB = await makeUser("practice-b");
});

afterAll(async () => {
  await prisma.$disconnect();
  database.cleanup();
});

describe("getPracticeForLesson", () => {
  it("makes one four-option question per lesson word with a single correct option", async () => {
    const payload = await practice.getPracticeForLesson("practice-test");

    expect(payload?.questions).toHaveLength(5);
    for (const question of payload!.questions) {
      expect(question.options).toHaveLength(4);
      expect(
        question.options.filter((option) => option.id === question.wordId),
      ).toHaveLength(1);
      expect(new Set(question.options.map((option) => option.text)).size).toBe(4);
    }
  });

  it("returns null for a lesson that does not exist", async () => {
    expect(await practice.getPracticeForLesson("nope")).toBeNull();
  });
});

describe("checkAnswer", () => {
  it("accepts the word's own id and names it as the correct option", async () => {
    const result = await practice.checkAnswer({
      lessonSlug: "practice-test",
      wordId: wordIds[0],
      chosenId: wordIds[0],
    });

    expect(result).toEqual({ correct: true, correctOptionId: wordIds[0] });
  });

  it("rejects a different word and still names the correct option", async () => {
    const result = await practice.checkAnswer({
      lessonSlug: "practice-test",
      wordId: wordIds[0],
      chosenId: wordIds[1],
    });

    expect(result).toEqual({ correct: false, correctOptionId: wordIds[0] });
  });

  it("refuses a question word from another lesson", async () => {
    const outsider = await prisma.word.create({
      data: { lessonId: otherLessonId, key: "eight", term: "eight", meaning: "eighth number", order: 1 },
    });

    await expect(
      practice.checkAnswer({
        lessonSlug: "practice-test",
        wordId: outsider.id,
        chosenId: wordIds[0],
      }),
    ).rejects.toBeInstanceOf(practice.UnknownPracticeWordError);
  });

  it("refuses an invented chosen id", async () => {
    await expect(
      practice.checkAnswer({
        lessonSlug: "practice-test",
        wordId: wordIds[0],
        chosenId: "made-up",
      }),
    ).rejects.toBeInstanceOf(practice.UnknownPracticeWordError);
  });
});

describe("recordAttempt", () => {
  it("scores the answers and stores the attempt for that user only", async () => {
    const result = await practice.recordAttempt({
      userId: userA,
      lessonSlug: "practice-test",
      answers: [
        { wordId: wordIds[0], chosenId: wordIds[0] },
        { wordId: wordIds[1], chosenId: wordIds[1] },
        { wordId: wordIds[2], chosenId: wordIds[0] },
      ],
    });

    expect(result).toMatchObject({ score: 2, total: 5 });

    const attempts = await prisma.practiceAttempt.findMany({
      where: { lessonId },
    });
    expect(attempts).toHaveLength(1);
    expect(attempts[0].userId).toBe(userA);
    expect(attempts[0].score).toBe(2);
    expect(attempts[0].total).toBe(5);
  });

  it("ignores answers for words outside the lesson instead of inflating the score", async () => {
    const outsider = await prisma.word.create({
      data: { lessonId: otherLessonId, key: "seven", term: "seven", meaning: "seventh number", order: 2 },
    });

    const result = await practice.recordAttempt({
      userId: userB,
      lessonSlug: "practice-test",
      answers: [
        { wordId: outsider.id, chosenId: outsider.id },
        { wordId: "invented", chosenId: "invented" },
        { wordId: wordIds[0], chosenId: wordIds[0] },
      ],
    });

    expect(result.score).toBe(1);
    expect(result.total).toBe(5);
    const stored = await prisma.practiceAttempt.findFirst({
      where: { userId: userB },
    });
    expect(stored?.score).toBe(1);
  });

  it("keeps one user's attempts out of another user's history", async () => {
    const attemptsA = await prisma.practiceAttempt.count({ where: { userId: userA } });
    const attemptsB = await prisma.practiceAttempt.count({ where: { userId: userB } });

    expect(attemptsA).toBe(1);
    expect(attemptsB).toBe(1);
  });

  it("counts each word once when the payload repeats it", async () => {
    // A double-submit, a retried request, or a tampered client can send the
    // same word many times. Score is out of the lesson's word count, so a
    // repeated word must not push it past that number.
    const repeated = Array.from({ length: 12 }, () => ({
      wordId: wordIds[0],
      chosenId: wordIds[0],
    }));

    const result = await practice.recordAttempt({
      userId: userA,
      lessonSlug: "practice-test",
      answers: repeated,
    });

    expect(result.total).toBe(5);
    expect(result.score).toBe(1);

    const stored = await prisma.practiceAttempt.findFirst({
      where: { userId: userA },
      orderBy: { createdAt: "desc" },
    });
    expect(stored?.score).toBe(1);
    expect(stored?.score).toBeLessThanOrEqual(stored?.total ?? 0);
  });
});
