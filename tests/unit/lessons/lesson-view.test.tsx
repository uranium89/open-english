import { render, screen, within } from "@testing-library/react";
import axe from "axe-core";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/lessons/actions", () => ({
  toggleWordLearned: vi.fn(),
}));

import { LessonView } from "@/components/lessons/lesson-view";
import type { LessonView as LessonViewModel } from "@/server/lessons/progress";

function lesson(overrides: Partial<LessonViewModel> = {}): LessonViewModel {
  return {
    id: "lesson-1",
    slug: "a1-greetings-and-introductions",
    title: "Greetings and introductions",
    level: "A1",
    description: "Sample lesson: say hello.",
    source: "sample",
    words: [
      {
        id: "w1",
        term: "hello",
        meaning: "a greeting",
        example: "Hello, I am Ana.",
        learned: true,
      },
      {
        id: "w2",
        term: "goodbye",
        meaning: "what you say when you leave",
        example: null,
        learned: true,
      },
      {
        id: "w3",
        term: "friend",
        meaning: "a person you like",
        example: "This is my friend Mia.",
        learned: false,
      },
    ],
    learnedCount: 2,
    totalCount: 3,
    completed: false,
    completedAt: null,
    ...overrides,
  };
}

describe("LessonView", () => {
  it("shows every word with term, meaning and an example or a fallback", () => {
    render(<LessonView lesson={lesson()} />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Greetings and introductions" }),
    ).toBeInTheDocument();
    expect(screen.getByText("hello")).toBeInTheDocument();
    expect(screen.getByText("a greeting")).toBeInTheDocument();
    expect(screen.getByText("Hello, I am Ana.")).toBeInTheDocument();
    // AC 1: a missing example is a visible fallback, not a blank.
    expect(
      screen.getByText("No example sentence for this word yet."),
    ).toBeInTheDocument();
  });

  it("shows the learned count and a progress bar with the same value", () => {
    render(<LessonView lesson={lesson()} />);

    expect(screen.getByText("2 of 3 learned")).toBeInTheDocument();
    const bar = screen.getByRole("progressbar", {
      name: "Words learned in this lesson",
    });
    expect(bar).toHaveAttribute("aria-valuenow", "2");
    expect(bar).toHaveAttribute("aria-valuemax", "3");
    expect(bar).toHaveAttribute("aria-valuetext", "2 of 3 words learned");
  });

  it("exposes each toggle as a pressed/unpressed button named for its word (AC 7)", () => {
    render(<LessonView lesson={lesson()} />);

    const learned = screen.getByRole("button", { name: "Learned — hello" });
    const notLearned = screen.getByRole("button", {
      name: "Mark as learned — friend",
    });

    expect(learned).toHaveAttribute("aria-pressed", "true");
    expect(notLearned).toHaveAttribute("aria-pressed", "false");
    expect(learned.tagName).toBe("BUTTON");
    // Regression guard: a disabled button blurs itself when activated, which
    // drops a keyboard user's focus after every toggle.
    expect(learned).not.toBeDisabled();
    expect(notLearned).not.toBeDisabled();
  });

  it("does not show the completion banner while words are unlearned", () => {
    render(<LessonView lesson={lesson()} />);
    expect(screen.queryByText("Lesson complete.")).not.toBeInTheDocument();
  });

  it("shows a complete state when the lesson is finished (AC 4/5)", () => {
    render(
      <LessonView
        lesson={lesson({
          completed: true,
          completedAt: new Date("2026-12-01T10:00:00Z"),
          learnedCount: 3,
          words: lesson().words.map((word) => ({ ...word, learned: true })),
        })}
      />,
    );

    expect(screen.getByText("Lesson complete.")).toBeInTheDocument();
    expect(screen.getByText("3 of 3 learned")).toBeInTheDocument();
    const words = within(screen.getByRole("list"));
    expect(words.getAllByRole("button", { pressed: true })).toHaveLength(3);
  });

  it("tells the learner whether the lesson is sample or reviewed", () => {
    const { unmount } = render(<LessonView lesson={lesson()} />);
    expect(screen.getByText("Sample content")).toBeInTheDocument();
    unmount();

    render(<LessonView lesson={lesson({ source: "reviewed" })} />);
    expect(screen.getByText("Reviewed content")).toBeInTheDocument();
  });

  it("has no serious or critical axe violations", async () => {
    const { container } = render(<LessonView lesson={lesson()} />);

    // jsdom has no layout engine; contrast is checked in a real browser and
    // recorded in test-result.md. No other rule is disabled.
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
