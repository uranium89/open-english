import type { Metadata } from "next";

import { LessonCatalog } from "@/components/lessons/lesson-catalog";
import { prisma } from "@/lib/db";
import { parseLevelParam } from "@/lib/lessons/levels";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Lesson catalog",
  description:
    "Browse English lessons by CEFR level, from A1 beginner to C2 proficient.",
};

type LessonsPageProps = {
  searchParams: Promise<{ level?: string | string[] }>;
};

export default async function LessonsPage({ searchParams }: LessonsPageProps) {
  const params = await searchParams;
  const selectedLevel = parseLevelParam(params.level);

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

  return <LessonCatalog lessons={lessons} selectedLevel={selectedLevel} />;
}
