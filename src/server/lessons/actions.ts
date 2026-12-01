"use server";

import { revalidatePath } from "next/cache";

import { setWordLearned } from "@/server/lessons/progress";
import { requireLessonUser } from "@/server/lessons/session";

export type ToggleWordInput = {
  wordId: string;
  learned: boolean;
  slug: string;
};

/**
 * Server action behind the per-word toggle.
 *
 * The user id comes from the session, never from the client payload; a signed
 * out caller is redirected to sign-in with the lesson as the return path.
 */
export async function toggleWordLearned({
  wordId,
  learned,
  slug,
}: ToggleWordInput): Promise<void> {
  const userId = await requireLessonUser(`/lessons/${slug}`);

  await setWordLearned({ userId, wordId, learned });
  revalidatePath(`/lessons/${slug}`);
}
