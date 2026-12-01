import { render, screen } from "@testing-library/react";
import axe from "axe-core";
import { describe, expect, it } from "vitest";

import { PracticeHub } from "@/components/practice/practice-hub";
import type { LessonSummary } from "@/lib/lessons/catalog";

const lessons: LessonSummary[] = [
  {
    id: "l1",
    slug: "a1-greetings",
    title: "Greetings",
    description: "Say hello",
    level: "A1",
    wordCount: 8,
    source: "sample",
  },
  {
    id: "l2",
    slug: "b1-work",
    title: "At work",
    description: null,
    level: "B1",
    wordCount: 10,
    source: "sample",
  },
];

describe("PracticeHub", () => {
  it("links every lesson at its practice route, grouped by level", () => {
    render(<PracticeHub lessons={lessons} />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Practice" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "A1 — Beginner" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "B1 — Intermediate" }),
    ).toBeInTheDocument();

    expect(screen.getByRole("link", { name: /Greetings/ })).toHaveAttribute(
      "href",
      "/lessons/a1-greetings/practice",
    );
    expect(screen.getByRole("link", { name: /At work/ })).toHaveAttribute(
      "href",
      "/lessons/b1-work/practice",
    );
    expect(screen.getByRole("link", { name: /Greetings/ })).toHaveTextContent(
      "8 words",
    );
  });

  it("hides levels with no lessons instead of showing six empty sections", () => {
    render(<PracticeHub lessons={lessons} />);
    expect(
      screen.queryByRole("heading", { level: 2, name: "C2 — Proficient" }),
    ).not.toBeInTheDocument();
  });

  it("offers the catalog when there is nothing to practise", () => {
    render(<PracticeHub lessons={[]} />);

    expect(screen.getByText("There is nothing to practise yet.")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Browse the lesson catalog" }),
    ).toHaveAttribute("href", "/lessons");
  });

  it("has no serious or critical axe violations", async () => {
    const { container } = render(<PracticeHub lessons={lessons} />);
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
