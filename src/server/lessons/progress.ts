import { prisma } from "@/lib/db";

/**
 * Per-user lesson progress (S-004).
 *
 * Every function takes `userId` explicitly and filters by it. That id must
 * always come from the server-side session (`requireLessonUser`), never from a
 * client payload — this module does no authentication of its own, so a caller
 * that passes an attacker-controlled id would be a bug at the call site.
 *
 * Completion is sticky: `LessonCompletion` is created once, when the last word
 * is marked, and unmarking never deletes it. The learned *count* still moves,
 * because "3 of 8" has to stay honest.
 */

export type LessonWordView = {
  id: string;
  term: string;
  meaning: string;
  example: string | null;
  learned: boolean;
};

export type LessonView = {
  id: string;
  slug: string;
  title: string;
  level: string;
  description: string | null;
  source: string;
  words: LessonWordView[];
  learnedCount: number;
  totalCount: number;
  completed: boolean;
  completedAt: Date | null;
};

export type LessonProgressSnapshot = {
  learnedCount: number;
  totalCount: number;
  completed: boolean;
  completedAt: Date | null;
};

export class UnknownWordError extends Error {
  constructor(wordId: string) {
    super(`Word ${wordId} does not exist`);
    this.name = "UnknownWordError";
  }
}

async function readProgress(
  userId: string,
  lessonId: string,
): Promise<LessonProgressSnapshot> {
  const [totalCount, learnedCount, completion] = await Promise.all([
    prisma.word.count({ where: { lessonId } }),
    prisma.wordProgress.count({ where: { userId, word: { lessonId } } }),
    prisma.lessonCompletion.findUnique({
      where: { userId_lessonId: { userId, lessonId } },
      select: { completedAt: true },
    }),
  ]);

  return {
    learnedCount,
    totalCount,
    completed: completion !== null,
    completedAt: completion?.completedAt ?? null,
  };
}

/**
 * Records completion once every word in the lesson is learned.
 *
 * `update: {}` is deliberate: if the row already exists it is left alone, so
 * `completedAt` never moves and a re-mark cannot create a second completion.
 */
async function recordCompletionIfFinished(userId: string, lessonId: string) {
  const [totalCount, learnedCount] = await Promise.all([
    prisma.word.count({ where: { lessonId } }),
    prisma.wordProgress.count({ where: { userId, word: { lessonId } } }),
  ]);

  if (totalCount === 0 || learnedCount < totalCount) return;

  await prisma.lessonCompletion.upsert({
    where: { userId_lessonId: { userId, lessonId } },
    create: { userId, lessonId },
    update: {},
  });
}

export async function getLessonForUser(
  userId: string,
  slug: string,
): Promise<LessonView | null> {
  const lesson = await prisma.lesson.findUnique({
    where: { slug },
    select: {
      id: true,
      slug: true,
      title: true,
      level: true,
      description: true,
      source: true,
      words: {
        orderBy: [{ order: "asc" }, { term: "asc" }],
        select: { id: true, term: true, meaning: true, example: true },
      },
      completions: {
        where: { userId },
        select: { completedAt: true },
        take: 1,
      },
    },
  });

  if (!lesson) return null;

  const progress = await prisma.wordProgress.findMany({
    where: { userId, wordId: { in: lesson.words.map((word) => word.id) } },
    select: { wordId: true },
  });
  const learnedIds = new Set(progress.map((row) => row.wordId));
  const words = lesson.words.map((word) => ({
    ...word,
    learned: learnedIds.has(word.id),
  }));
  const learnedCount = words.filter((word) => word.learned).length;
  const completion = lesson.completions[0] ?? null;

  return {
    id: lesson.id,
    slug: lesson.slug,
    title: lesson.title,
    level: lesson.level,
    description: lesson.description,
    source: lesson.source,
    words,
    learnedCount,
    totalCount: words.length,
    completed: completion !== null,
    completedAt: completion?.completedAt ?? null,
  };
}

export type SetWordLearnedInput = {
  userId: string;
  wordId: string;
  learned: boolean;
};

/**
 * Marks or unmarks one word for one user and returns the lesson's fresh counts.
 *
 * Marking twice is idempotent (unique `(userId, wordId)` + upsert). Re-marking
 * bumps `updatedAt`, which is what lets the Sprint 3 streak count a day where a
 * word was marked, not only a day where a lesson was completed.
 */
export async function setWordLearned({
  userId,
  wordId,
  learned,
}: SetWordLearnedInput): Promise<LessonProgressSnapshot> {
  const word = await prisma.word.findUnique({
    where: { id: wordId },
    select: { id: true, lessonId: true },
  });

  if (!word) throw new UnknownWordError(wordId);

  if (learned) {
    await prisma.wordProgress.upsert({
      where: { userId_wordId: { userId, wordId } },
      create: { userId, wordId },
      update: { updatedAt: new Date() },
    });
    await recordCompletionIfFinished(userId, word.lessonId);
  } else {
    // Scoped by userId: unmarking removes this user's row only.
    await prisma.wordProgress.deleteMany({ where: { userId, wordId } });
  }

  return readProgress(userId, word.lessonId);
}
