import Link from "next/link";

import {
  groupLessonsByLevel,
  type LessonSummary,
} from "@/lib/lessons/catalog";
import { levelName } from "@/lib/lessons/levels";

/**
 * Practice hub (S-005 entry point). The primary navigation and the home page
 * both link to `/practice`, so this page has to be a real destination: one
 * link per lesson that has words to practise, grouped by CEFR level.
 *
 * Presentational on purpose — the page fetches, this component renders, which
 * keeps it testable without a database or a session.
 */
export function PracticeHub({ lessons }: { lessons: LessonSummary[] }) {
  const groups = groupLessonsByLevel(lessons).filter(
    (group) => group.lessons.length > 0,
  );

  return (
    <div className="container py-10 md:py-14">
      <header className="max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
          Practice
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">
          Pick a lesson and answer one question per word. You see whether you
          were right straight away, and your score at the end.
        </p>
      </header>

      {groups.length === 0 ? (
        <div className="mt-8 max-w-2xl rounded-xl border border-dashed bg-muted/40 p-6">
          <p className="font-medium">There is nothing to practise yet.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Practice uses the words in a lesson, and the catalog is empty.
          </p>
          <p className="mt-2">
            <Link
              href="/lessons"
              className="inline-flex min-h-11 items-center rounded-sm text-sm font-medium text-primary underline underline-offset-4"
            >
              Browse the lesson catalog
            </Link>
          </p>
        </div>
      ) : (
        groups.map((group) => {
          const headingId = `practice-level-${group.code}`;

          return (
            <section
              key={group.code}
              aria-labelledby={headingId}
              className="mt-10"
            >
              <h2 id={headingId} className="text-2xl font-semibold">
                {levelName(group.code)}
              </h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {group.lessons.map((lesson) => (
                  <li key={lesson.id}>
                    <Link
                      href={`/lessons/${lesson.slug}/practice`}
                      className="flex min-h-11 flex-wrap items-baseline justify-between gap-x-3 gap-y-1 rounded-xl border bg-card p-4 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span className="font-medium">{lesson.title}</span>
                      <span className="text-sm text-muted-foreground">
                        {lesson.wordCount}{" "}
                        {lesson.wordCount === 1 ? "word" : "words"}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })
      )}
    </div>
  );
}
