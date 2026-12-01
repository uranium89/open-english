import { prisma } from "@/lib/db";
import {
  buildQuestions,
  countCorrect,
  type PracticeQuestion,
} from "@/lib/practice/questions";

/**
 * Server side of practice (S-005).
 *
 * Correctness is decided here, never from a value the client sends: an answer
 * is right when the chosen option is the question's own word. The client gets
 * terms and option texts, never a "correct" flag.
 *
 * Like `server/lessons/progress`, every function that writes takes `userId`
 * explicitly; the caller must have resolved it from the session.
 */

export type PracticePayload = {
  lessonId: string;
  slug: string;
  title: string;
  level: string;
  questions: PracticeQuestion[];
};

export type AnswerInput = {
  lessonSlug: string;
  wordId: string;
  chosenId: string;
};

export type AnswerResult = {
  correct: boolean;
  correctOptionId: string;
};

export type AttemptInput = AnswerInput & { userId: string };

export class UnknownPracticeWordError extends Error {
  constructor(wordId: string) {
    super(`Word ${wordId} is not part of this practice set`);
    this.name = "UnknownPracticeWordError";
  }
}

/** Enough distractors exist only if the lesson plus its level pool has 2+ words. */
export async function getPracticeForLesson(
  slug: string,
): Promise<PracticePayload | null> {
  const lesson = await prisma.lesson.findUnique({
    where: { slug },
    select: {
      id: true,
      slug: true,
      title: true,
      level: true,
      words: {
        orderBy: [{ order: "asc" }, { term: "asc" }],
        select: { id: true, term: true, meaning: true },
      },
    },
  });

  if (!lesson) return null;

  // Only fetch the fallback pool when it is actually needed.
  const fallback =
    lesson.words.length >= 4
      ? []
      : await prisma.word.findMany({
          where: { lesson: { level: lesson.level }, lessonId: { not: lesson.id } },
          select: { id: true, term: true, meaning: true },
          take: 40,
        });

  return {
    lessonId: lesson.id,
    slug: lesson.slug,
    title: lesson.title,
    level: lesson.level,
    questions: buildQuestions(lesson.words, fallback),
  };
}

/** Grades one answer on the server; the correct option is only named here. */
export async function checkAnswer({
  lessonSlug,
  wordId,
  chosenId,
}: AnswerInput): Promise<AnswerResult> {
  const questionWord = await prisma.word.findFirst({
    where: { id: wordId, lesson: { slug: lessonSlug } },
    select: { id: true },
  });

  if (!questionWord) throw new UnknownPracticeWordError(wordId);

  if (chosenId !== questionWord.id) {
    const chosen = await prisma.word.findUnique({
      where: { id: chosenId },
      select: { id: true },
    });
    if (!chosen) throw new UnknownPracticeWordError(chosenId);
  }

  return {
    correct: chosenId === questionWord.id,
    correctOptionId: questionWord.id,
  };
}

export type AttemptResult = {
  attemptId: string;
  score: number;
  total: number;
};

/**
 * Records a finished practice run.
 *
 * `total` is the lesson's word count. `score` counts one answer per lesson
 * word, so it cannot exceed `total` even if the payload repeats a word or
 * carries ids that are not in this lesson. This is not an anti-cheat measure:
 * the client knows the word id it answers, and practice is practice.
 */
export async function recordAttempt({
  userId,
  lessonSlug,
  answers,
}: {
  userId: string;
  lessonSlug: string;
  answers: { wordId: string; chosenId: string }[];
}): Promise<AttemptResult> {
  const lesson = await prisma.lesson.findUnique({
    where: { slug: lessonSlug },
    select: { id: true, words: { select: { id: true } } },
  });

  if (!lesson) throw new UnknownPracticeWordError(lessonSlug);

  const lessonWordIds = new Set(lesson.words.map((word) => word.id));
  const validAnswers = answers.filter(
    (answer) =>
      lessonWordIds.has(answer.wordId) &&
      typeof answer.chosenId === "string" &&
      answer.chosenId.length > 0,
  );

  // One answer per word. A repeated word (double submit, retry, tampered
  // client) counts its first answer only, so the score can never exceed the
  // lesson's word count. Without this, twelve copies of one correct word
  // produced "12 / 5".
  const firstAnswerByWord = new Map<string, { wordId: string; chosenId: string }>();
  for (const answer of validAnswers) {
    if (!firstAnswerByWord.has(answer.wordId)) {
      firstAnswerByWord.set(answer.wordId, answer);
    }
  }
  const scoredAnswers = [...firstAnswerByWord.values()];
  const score = countCorrect(scoredAnswers);

  const attempt = await prisma.practiceAttempt.create({
    data: {
      userId,
      lessonId: lesson.id,
      score,
      total: lesson.words.length,
    },
    select: { id: true },
  });

  return {
    attemptId: attempt.id,
    score,
    total: lesson.words.length,
  };
}
