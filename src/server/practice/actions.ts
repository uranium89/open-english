"use server";

import {
  checkAnswer,
  recordAttempt,
  type AnswerResult,
  type AttemptResult,
} from "@/server/practice/practice";
import { requireLessonUser } from "@/server/lessons/session";

/**
 * Practice server actions. The user id comes from the session; the client only
 * sends a lesson slug, word ids and the answer set.
 */

export async function submitPracticeAnswer(input: {
  lessonSlug: string;
  wordId: string;
  chosenId: string;
}): Promise<AnswerResult> {
  await requireLessonUser(`/lessons/${input.lessonSlug}/practice`);
  return checkAnswer(input);
}

export async function finishPractice(input: {
  lessonSlug: string;
  answers: { wordId: string; chosenId: string }[];
}): Promise<AttemptResult> {
  const userId = await requireLessonUser(`/lessons/${input.lessonSlug}/practice`);
  return recordAttempt({
    userId,
    lessonSlug: input.lessonSlug,
    answers: input.answers,
  });
}
