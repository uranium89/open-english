import { LEVELS, levelName, type LevelCode } from "@/lib/lessons/levels";

/** The fields the catalog needs; a subset of the `Lesson` row. */
export type LessonSummary = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  level: string;
  wordCount: number;
  /** "reviewed" passed the CONTENT.md checklist; anything else is sample. */
  source: string;
};

export type LevelGroup = {
  code: LevelCode;
  /** `A1 — Beginner` */
  label: string;
  lessons: LessonSummary[];
};

/**
 * Groups lessons under every CEFR level, in curriculum order.
 *
 * Empty levels are kept on purpose: the catalog shows A1–C2 as a progression,
 * and an empty level's section is how AC 3 gets its empty state without
 * staging fake data. Lessons outside the taxonomy are ignored here — the seed
 * validates them, and a stray level should not break the page.
 */
export function groupLessonsByLevel(
  lessons: readonly LessonSummary[],
): LevelGroup[] {
  return LEVELS.map((code) => ({
    code,
    label: levelName(code),
    lessons: lessons.filter((lesson) => lesson.level === code),
  }));
}

/** Narrows lessons to one level; `null` keeps the whole catalog. */
export function filterLessonsByLevel(
  lessons: readonly LessonSummary[],
  level: LevelCode | null,
): LessonSummary[] {
  if (level === null) return [...lessons];
  return lessons.filter((lesson) => lesson.level === level);
}

/** Total words across the given lessons, for the catalog summary line. */
export function countWords(lessons: readonly LessonSummary[]): number {
  return lessons.reduce((total, lesson) => total + lesson.wordCount, 0);
}
