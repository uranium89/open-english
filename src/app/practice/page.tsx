import type { Metadata } from "next";

import { PracticeHub } from "@/components/practice/practice-hub";
import { prisma } from "@/lib/db";
import { requireLessonUser } from "@/server/lessons/session";

/**
 * `/practice` — the destination behind the Practice nav item and the home
 * page's "Try a practice set" button. Both existed before this page did, so
 * every primary entry point returned 404 (S-005 follow-up).
 *
 * Signed-in only, like the exercise itself: the hub's links all go to
 * `/lessons/[slug]/practice`, which redirects to sign-in anyway.
 */

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Practice",
  description: "Answer practice questions on the words from an English lesson.",
};

export default async function PracticePage() {
  await requireLessonUser("/practice");

  const rows = await prisma.lesson.findMany({
    select: {
      id: true,
      slug: true,
      title: true,
      description: true,
      level: true,
      source: true,
      _count: { select: { words: true } },
    },
    orderBy: [{ level: "asc" }, { order: "asc" }],
  });

  const lessons = rows.map(({ _count, ...lesson }) => ({
    ...lesson,
    wordCount: _count.words,
  }));

  return <PracticeHub lessons={lessons} />;
}
