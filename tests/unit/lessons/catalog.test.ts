import { describe, expect, it } from "vitest";

import {
  countWords,
  filterLessonsByLevel,
  groupLessonsByLevel,
  type LessonSummary,
} from "@/lib/lessons/catalog";

function lesson(
  slug: string,
  level: string,
  wordCount = 8,
): LessonSummary {
  return {
    id: slug,
    slug,
    title: slug,
    description: null,
    level,
    wordCount,
    source: "sample",
  };
}

const lessons: LessonSummary[] = [
  lesson("a1-one", "A1"),
  lesson("a1-two", "A1"),
  lesson("a2-one", "A2"),
  lesson("b2-one", "B2", 5),
];

describe("groupLessonsByLevel", () => {
  it("returns every level in order, including empty ones", () => {
    const groups = groupLessonsByLevel(lessons);

    expect(groups.map((group) => group.code)).toEqual([
      "A1",
      "A2",
      "B1",
      "B2",
      "C1",
      "C2",
    ]);
    expect(groups.find((group) => group.code === "B1")?.lessons).toEqual([]);
    expect(groups.find((group) => group.code === "C1")?.lessons).toEqual([]);
  });

  it("puts each lesson under its own level and keeps the order given", () => {
    const groups = groupLessonsByLevel(lessons);

    expect(groups.find((group) => group.code === "A1")?.lessons).toHaveLength(2);
    expect(groups.find((group) => group.code === "A1")?.lessons[0].slug).toBe(
      "a1-one",
    );
    expect(groups.find((group) => group.code === "B2")?.lessons).toHaveLength(1);
  });

  it("ignores lessons with a level outside the taxonomy", () => {
    const groups = groupLessonsByLevel([...lessons, lesson("odd", "Z9")]);
    const grouped = groups.flatMap((group) => group.lessons);

    expect(grouped.map((item) => item.slug)).not.toContain("odd");
  });
});

describe("filterLessonsByLevel", () => {
  it("narrows to one level", () => {
    expect(filterLessonsByLevel(lessons, "A1").map((item) => item.slug)).toEqual(
      ["a1-one", "a1-two"],
    );
  });

  it("returns everything when no level is selected", () => {
    expect(filterLessonsByLevel(lessons, null)).toHaveLength(lessons.length);
  });

  it("returns nothing for an empty level", () => {
    expect(filterLessonsByLevel(lessons, "C1")).toEqual([]);
  });
});

describe("countWords", () => {
  it("sums word counts", () => {
    expect(countWords(lessons)).toBe(29);
    expect(countWords([])).toBe(0);
  });
});
