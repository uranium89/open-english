import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PracticeRunner } from "@/components/practice/practice-runner";
import { requireLessonUser } from "@/server/lessons/session";
import { getPracticeForLesson } from "@/server/practice/practice";

/**
 * Practice route (S-005): `/lessons/[slug]/practice`.
 *
 * Signed-in only, like the lesson itself. The question set is shuffled per
 * request on the server, so opening the page twice gives a different order.
 */

export const dynamic = "force-dynamic";

type PracticePageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: PracticePageProps): Promise<Metadata> {
  const { slug } = await params;
  return { title: `Practice: ${slug.replace(/-/g, " ")}` };
}

export default async function PracticePage({ params }: PracticePageProps) {
  const { slug } = await params;
  await requireLessonUser(`/lessons/${slug}/practice`);

  const practice = await getPracticeForLesson(slug);
  if (!practice) notFound();

  if (practice.questions.length === 0) {
    return (
      <div className="container max-w-2xl py-10 md:py-14">
        <h1 className="text-3xl font-bold tracking-tight">{practice.title}</h1>
        <p className="mt-4 text-muted-foreground">
          This lesson has no words to practise yet.
        </p>
        <Link
          href={`/lessons/${slug}`}
          className="mt-6 inline-flex min-h-11 items-center rounded-sm text-sm font-medium text-primary underline underline-offset-4"
        >
          Back to the lesson
        </Link>
      </div>
    );
  }

  return (
    <PracticeRunner
      lessonSlug={practice.slug}
      lessonTitle={practice.title}
      questions={practice.questions}
    />
  );
}
