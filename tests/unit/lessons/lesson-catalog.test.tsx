import { render, screen, within } from "@testing-library/react";
import axe from "axe-core";
import { describe, expect, it } from "vitest";

import { LessonCatalog } from "@/components/lessons/lesson-catalog";
import type { LessonSummary } from "@/lib/lessons/catalog";

function lesson(slug: string, title: string, level: string): LessonSummary {
  return {
    id: slug,
    slug,
    title,
    description: `${title} — sample description`,
    level,
    wordCount: 8,
    source: "sample",
  };
}

const lessons: LessonSummary[] = [
  lesson("a1-greetings", "Greetings and introductions", "A1"),
  lesson("a1-numbers", "Numbers and days", "A1"),
  lesson("b1-work", "Work and meetings", "B1"),
];

describe("LessonCatalog", () => {
  it("groups lessons under a heading for every CEFR level", () => {
    render(<LessonCatalog lessons={lessons} selectedLevel={null} />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Lesson catalog" }),
    ).toBeInTheDocument();

    for (const label of [
      "A1 — Beginner",
      "A2 — Elementary",
      "B1 — Intermediate",
      "B2 — Upper intermediate",
      "C1 — Advanced",
      "C2 — Proficient",
    ]) {
      expect(
        screen.getByRole("heading", { level: 2, name: label }),
      ).toBeInTheDocument();
    }
  });

  it("puts each lesson in the section for its own level", () => {
    render(<LessonCatalog lessons={lessons} selectedLevel={null} />);

    const a1 = screen.getByRole("region", { name: "A1 — Beginner" });
    expect(
      within(a1).getByRole("heading", {
        level: 3,
        name: "Greetings and introductions",
      }),
    ).toBeInTheDocument();
    expect(
      within(a1).getByRole("link", { name: "Numbers and days" }),
    ).toHaveAttribute("href", "/lessons/a1-numbers");

    const b1 = screen.getByRole("region", { name: "B1 — Intermediate" });
    expect(within(b1).getAllByRole("heading", { level: 3 })).toHaveLength(1);
  });

  it("shows an empty state for an unseeded level when browsing all levels", () => {
    render(<LessonCatalog lessons={lessons} selectedLevel={null} />);

    const c1 = screen.getByRole("region", { name: "C1 — Advanced" });
    expect(
      within(c1).getByText("C1 — Advanced has no lessons yet."),
    ).toBeInTheDocument();
    // No "back" link is needed while already browsing everything.
    expect(
      within(c1).queryByRole("link", { name: "Back to all levels" }),
    ).not.toBeInTheDocument();
  });

  it("renders the empty state naming the level, with a link back, for an empty level filter", () => {
    render(<LessonCatalog lessons={lessons} selectedLevel="C2" />);

    expect(
      screen.getByText("C2 — Proficient has no lessons yet."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Back to all levels" }),
    ).toHaveAttribute("href", "/lessons");

    // Only the selected level is shown.
    expect(
      screen.queryByRole("heading", { level: 2, name: "A1 — Beginner" }),
    ).not.toBeInTheDocument();
  });

  it("shows only the selected level's lessons when filtered", () => {
    render(<LessonCatalog lessons={lessons} selectedLevel="A1" />);

    expect(
      screen.getByRole("heading", { level: 2, name: "A1 — Beginner" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { level: 2, name: "B1 — Intermediate" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Greetings and introductions" }),
    ).toBeInTheDocument();
  });

  it("exposes the filter as links with the URL param and a visible focus ring", () => {
    render(<LessonCatalog lessons={lessons} selectedLevel="A1" />);

    const filter = screen.getByRole("navigation", {
      name: "Filter lessons by level",
    });
    const all = within(filter).getByRole("link", { name: "All levels" });
    const a1 = within(filter).getByRole("link", { name: /^A1 — Beginner$/ });
    const c2 = within(filter).getByRole("link", { name: /^C2 — Proficient$/ });

    expect(all).toHaveAttribute("href", "/lessons");
    expect(a1).toHaveAttribute("href", "/lessons?level=A1");
    expect(a1).toHaveAttribute("aria-current", "page");
    expect(all).not.toHaveAttribute("aria-current");
    expect(c2).toHaveAttribute("href", "/lessons?level=C2");

    for (const link of [all, a1, c2]) {
      expect(link.className).toContain("focus-visible:ring-2");
    }
  });

  it("names the level in the summary line when a filtered level is empty", () => {
    render(<LessonCatalog lessons={lessons} selectedLevel="C2" />);

    expect(
      screen.getByText("No lessons at C2 — Proficient."),
    ).toBeInTheDocument();
  });

  it("summarises the visible lessons, not the whole catalog, when filtered", () => {
    render(<LessonCatalog lessons={lessons} selectedLevel="A1" />);

    expect(
      screen.getByText("2 lessons, 16 words at this level."),
    ).toBeInTheDocument();
  });

  it("renders one empty-catalog panel when there are no lessons at all", () => {
    render(<LessonCatalog lessons={[]} selectedLevel={null} />);

    expect(screen.getByText("The catalog is empty.")).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { level: 2, name: "A1 — Beginner" }),
    ).not.toBeInTheDocument();
  });

  it("labels every lesson's provenance and marks an all-sample level", () => {
    render(<LessonCatalog lessons={lessons} selectedLevel={null} />);

    expect(screen.getAllByText("Sample content")).toHaveLength(3);
    const b1 = screen.getByRole("region", { name: "B1 — Intermediate" });
    expect(
      within(b1).getByText(/Sample lessons only/),
    ).toBeInTheDocument();
  });

  it("does not call a mixed level sample-only and names reviewed content", () => {
    const mixed = [
      { ...lesson("a1-greetings", "Greetings", "A1"), source: "reviewed" },
      lesson("a1-numbers", "Numbers and days", "A1"),
    ];
    render(<LessonCatalog lessons={mixed} selectedLevel={null} />);

    expect(screen.getByText("Reviewed content")).toBeInTheDocument();
    const a1 = screen.getByRole("region", { name: "A1 — Beginner" });
    expect(
      within(a1).queryByText(/Sample lessons only/),
    ).not.toBeInTheDocument();
  });

  it("has no serious or critical axe violations", async () => {
    const { container } = render(
      <LessonCatalog lessons={lessons} selectedLevel={null} />,
    );

    const results = await axe.run(container, {
      rules: { "color-contrast": { enabled: false } },
    });
    const seriousOrCritical = results.violations.filter(
      (violation) =>
        violation.impact === "serious" || violation.impact === "critical",
    );

    expect(seriousOrCritical).toEqual([]);
  });
});
