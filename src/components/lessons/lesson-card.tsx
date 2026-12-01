import Link from "next/link";

import { SourceBadge } from "@/components/lessons/source-badge";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import type { LessonSummary } from "@/lib/lessons/catalog";

/**
 * One lesson in the catalog. The card is not itself a link: the title is, so
 * the accessible name is the lesson title and screen readers do not announce
 * the whole card as a single control.
 */
export function LessonCard({ lesson }: { lesson: LessonSummary }) {
  return (
    <Card className="h-full transition-shadow hover:shadow-md focus-within:ring-2 focus-within:ring-ring">
      <CardHeader>
        <h3 className="text-lg font-semibold leading-snug">
          <Link
            href={`/lessons/${lesson.slug}`}
            className="rounded-sm underline-offset-4 hover:underline"
          >
            {lesson.title}
          </Link>
        </h3>
        {lesson.description ? (
          <CardDescription className="line-clamp-2">
            {lesson.description}
          </CardDescription>
        ) : null}
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">
            {lesson.wordCount} {lesson.wordCount === 1 ? "word" : "words"}
          </p>
          <SourceBadge source={lesson.source} />
        </div>
      </CardContent>
    </Card>
  );
}
