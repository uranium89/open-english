import Link from "next/link";

import { SourceBadge } from "@/components/lessons/source-badge";
import { WordToggle } from "@/components/lessons/word-toggle";
import { Button } from "@/components/ui/button";

import type { LessonView as LessonViewModel } from "@/server/lessons/progress";
import { isLevelCode, levelName } from "@/lib/lessons/levels";

/**
 * Presentational lesson page (AC 1/4/5/7). Server-rendered: the count and the
 * completion banner come from the database on every request, so a reload is the
 * source of truth and there is no client copy of the learner's state.
 */
export function LessonView({ lesson }: { lesson: LessonViewModel }) {
  const { words, learnedCount, totalCount, completed } = lesson;
  const percent =
    totalCount === 0 ? 0 : Math.round((learnedCount / totalCount) * 100);

  return (
    <div>
      <div className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="container flex flex-wrap items-center justify-between gap-3 py-3">
          <p className="text-sm font-medium" aria-live="polite">
            {learnedCount} of {totalCount} learned
          </p>
          <div
            role="progressbar"
            aria-label="Words learned in this lesson"
            aria-valuemin={0}
            aria-valuemax={totalCount}
            aria-valuenow={learnedCount}
            aria-valuetext={`${learnedCount} of ${totalCount} words learned`}
            className="h-2 w-full max-w-xs overflow-hidden rounded-full bg-muted"
          >
            <div
              className="h-full rounded-full bg-primary transition-[width]"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      </div>

      <div className="container max-w-3xl py-8 md:py-12">
        <Link
          href="/lessons"
          className="inline-flex min-h-11 items-center rounded-sm text-sm font-medium text-primary underline underline-offset-4"
        >
          Back to lesson catalog
        </Link>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <p className="text-sm font-medium uppercase tracking-wide text-accent">
            {isLevelCode(lesson.level) ? levelName(lesson.level) : lesson.level}
          </p>
          <SourceBadge source={lesson.source} />
        </div>
        <h1 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
          {lesson.title}
        </h1>
        {lesson.description ? (
          <p className="mt-3 text-lg text-muted-foreground">
            {lesson.description}
          </p>
        ) : null}

        {completed ? (
          <div
            role="status"
            className="mt-6 rounded-xl border bg-card p-4 shadow-sm"
          >
            <p className="font-medium">Lesson complete.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              You finished every word. Completion is recorded once, so unmarking
              a word will not undo it.
            </p>
          </div>
        ) : null}

        <h2 className="mt-8 text-xl font-semibold">
          Words in this lesson
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Ready to test yourself? The practice set uses these words.
        </p>
        <Button asChild variant="outline" className="mt-3">
          <Link href={`/lessons/${lesson.slug}/practice`}>
            Practise these words
          </Link>
        </Button>
        <ul className="mt-4 space-y-4">
          {words.map((word) => (
            <li
              key={word.id}
              className="rounded-xl border bg-card p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-lg font-semibold">{word.term}</p>
                  <p className="mt-1 text-muted-foreground">{word.meaning}</p>
                  {word.example ? (
                    <p className="mt-2 text-sm text-muted-foreground">
                      <span className="font-medium text-foreground">
                        Example:
                      </span>{" "}
                      {word.example}
                    </p>
                  ) : (
                    <p className="mt-2 text-sm italic text-muted-foreground">
                      No example sentence for this word yet.
                    </p>
                  )}
                </div>
                <WordToggle
                  wordId={word.id}
                  term={word.term}
                  learned={word.learned}
                  slug={lesson.slug}
                />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
