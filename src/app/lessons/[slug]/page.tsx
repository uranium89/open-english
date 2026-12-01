import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { prisma } from "@/lib/db";
import { isLevelCode, levelName } from "@/lib/lessons/levels";

/**
 * Placeholder lesson route (AC 4). S-004 replaces this body with the real
 * vocabulary lesson; for now it proves the catalog links reach a page.
 */

export const dynamic = "force-dynamic";

type LessonPageProps = {
  params: Promise<{ slug: string }>;
};

async function findLesson(slug: string) {
  return prisma.lesson.findUnique({
    where: { slug },
    select: {
      title: true,
      level: true,
      description: true,
      _count: { select: { words: true } },
    },
  });
}

export async function generateMetadata({
  params,
}: LessonPageProps): Promise<Metadata> {
  const { slug } = await params;
  const lesson = await findLesson(slug);
  return { title: lesson ? lesson.title : "Lesson not found" };
}

export default async function LessonPage({ params }: LessonPageProps) {
  const { slug } = await params;
  const lesson = await findLesson(slug);

  if (!lesson) notFound();

  return (
    <div className="container max-w-2xl py-10 md:py-14">
      <Link
        href="/lessons"
        className="rounded-sm text-sm font-medium text-primary underline underline-offset-4"
      >
        Back to lesson catalog
      </Link>

      <p className="mt-6 text-sm font-medium uppercase tracking-wide text-accent">
        {isLevelCode(lesson.level) ? levelName(lesson.level) : lesson.level}
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
        {lesson.title}
      </h1>
      {lesson.description ? (
        <p className="mt-3 text-lg text-muted-foreground">
          {lesson.description}
        </p>
      ) : null}

      <div className="mt-8 rounded-xl border border-dashed bg-muted/40 p-6">
        <p className="font-medium">
          {lesson._count.words} words are ready for this lesson.
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Reading and marking words as learned arrives in the next story
          (S-004). This page is a placeholder so catalog links work today.
        </p>
      </div>
    </div>
  );
}
