import Link from "next/link";

import { LessonCard } from "@/components/lessons/lesson-card";
import { LevelFilter } from "@/components/lessons/level-filter";
import {
  countWords,
  groupLessonsByLevel,
  type LessonSummary,
  type LevelGroup,
} from "@/lib/lessons/catalog";
import { levelName, type LevelCode } from "@/lib/lessons/levels";

type LessonCatalogProps = {
  /** Every lesson in the catalog, already ordered by level then lesson order. */
  lessons: LessonSummary[];
  /** `null` means "all levels"; otherwise the catalog shows that level only. */
  selectedLevel: LevelCode | null;
};

function EmptyLevel({
  group,
  showBackLink,
}: {
  group: LevelGroup;
  showBackLink: boolean;
}) {
  return (
    <div className="mt-4 max-w-2xl rounded-xl border border-dashed bg-muted/40 p-6">
      <p className="font-medium">{group.label} has no lessons yet.</p>
      <p className="mt-1 text-sm text-muted-foreground">
        We are still writing this level. Every other level is available now.
      </p>
      {showBackLink ? (
        <p className="mt-2">
          <Link
            href="/lessons"
            className="inline-flex min-h-11 items-center rounded-sm text-sm font-medium text-primary underline underline-offset-4"
          >
            Back to all levels
          </Link>
        </p>
      ) : null}
    </div>
  );
}

function EmptyCatalog() {
  return (
    <div className="mt-6 max-w-2xl rounded-xl border border-dashed bg-muted/40 p-6">
      <p className="font-medium">The catalog is empty.</p>
      <p className="mt-1 text-sm text-muted-foreground">
        No lessons have been published yet. If you are running this locally,
        seed the database with <code>npm run db:seed</code>.
      </p>
    </div>
  );
}

function LevelSection({
  group,
  showBackLink,
}: {
  group: LevelGroup;
  showBackLink: boolean;
}) {
  const headingId = `level-${group.code}`;

  return (
    <section aria-labelledby={headingId} className="mt-10 scroll-mt-24">
      <h2 id={headingId} className="text-2xl font-semibold">
        {group.label}
      </h2>
      {group.lessons.length > 0 &&
      group.lessons.every((lesson) => lesson.source !== "reviewed") ? (
        <p className="mt-2 text-sm text-muted-foreground">
          Sample lessons only — reviewed content is still being written for this
          level.
        </p>
      ) : null}
      {group.lessons.length > 0 ? (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {group.lessons.map((lesson) => (
            <li key={lesson.id}>
              <LessonCard lesson={lesson} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyLevel group={group} showBackLink={showBackLink} />
      )}
    </section>
  );
}

/**
 * Catalog grouped by CEFR level (AC 1) with a URL-driven filter (AC 2).
 *
 * Grouping happens over all six levels, so an empty level still gets its
 * heading. When a single level is selected with no lessons, the empty state
 * names that level and offers the way back (AC 3).
 */
export function LessonCatalog({ lessons, selectedLevel }: LessonCatalogProps) {
  const groups = groupLessonsByLevel(lessons);
  const visibleGroups =
    selectedLevel === null
      ? groups
      : groups.filter((group) => group.code === selectedLevel);
  const isFiltered = selectedLevel !== null;
  const visibleLessons = visibleGroups.flatMap((group) => group.lessons);
  const totalWords = countWords(visibleLessons);
  const catalogIsEmpty = lessons.length === 0;

  // The summary names the level when a filtered level has nothing, so the
  // learner is never told a vague "nothing to show" on a shared link.
  const summary = catalogIsEmpty
    ? null
    : visibleLessons.length === 0 && selectedLevel !== null
      ? `No lessons at ${levelName(selectedLevel)}.`
      : `${visibleLessons.length} ${
          visibleLessons.length === 1 ? "lesson" : "lessons"
        }, ${totalWords} ${totalWords === 1 ? "word" : "words"}${
          isFiltered ? " at this level" : " across all levels"
        }.`;

  return (
    <div className="container py-10 md:py-14">
      <header className="max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
          Lesson catalog
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">
          Lessons are organised by CEFR level, from A1 (beginner) to C2
          (proficient). Pick your level, or browse everything.
        </p>
      </header>

      <LevelFilter selected={selectedLevel} />

      {catalogIsEmpty ? (
        <EmptyCatalog />
      ) : (
        <>
          <p aria-live="polite" className="mt-6 text-sm text-muted-foreground">
            {summary}
          </p>

          {visibleGroups.map((group) => (
            <LevelSection
              key={group.code}
              group={group}
              showBackLink={isFiltered && group.lessons.length === 0}
            />
          ))}
        </>
      )}
    </div>
  );
}
