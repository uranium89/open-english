import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { LessonView } from "@/components/lessons/lesson-view";
import { getLessonForUser } from "@/server/lessons/progress";
import { prisma } from "@/lib/db";
import { requireLessonUser } from "@/server/lessons/session";

/**
 * Lesson page (S-004). The catalog is public; this page is not: a signed-out
 * request is redirected to sign-in with this lesson as the return path, and
 * the progress queries are scoped to the session user.
 */

export const dynamic = "force-dynamic";

type LessonPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: LessonPageProps): Promise<Metadata> {
  const { slug } = await params;
  const lesson = await prisma.lesson.findUnique({
    where: { slug },
    select: { title: true },
  });

  return { title: lesson ? lesson.title : "Lesson not found" };
}

export default async function LessonPage({ params }: LessonPageProps) {
  const { slug } = await params;
  const userId = await requireLessonUser(`/lessons/${slug}`);
  const lesson = await getLessonForUser(userId, slug);

  if (!lesson) notFound();

  return <LessonView lesson={lesson} />;
}
