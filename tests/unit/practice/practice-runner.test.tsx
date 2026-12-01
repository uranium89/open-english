import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import axe from "axe-core";
import { beforeEach, describe, expect, it, vi } from "vitest";

const submitPracticeAnswer = vi.fn();
const finishPractice = vi.fn();

vi.mock("@/server/practice/actions", () => ({
  submitPracticeAnswer: (...args: unknown[]) => submitPracticeAnswer(...args),
  finishPractice: (...args: unknown[]) => finishPractice(...args),
}));

import { PracticeRunner } from "@/components/practice/practice-runner";
import type { PracticeQuestion } from "@/lib/practice/questions";

const questions: PracticeQuestion[] = [
  {
    wordId: "w1",
    term: "hello",
    options: [
      { id: "w1", text: "a greeting" },
      { id: "w2", text: "what you say when you leave" },
      { id: "w3", text: "a polite word" },
      { id: "w4", text: "an apology" },
    ],
  },
  {
    wordId: "w2",
    term: "goodbye",
    options: [
      { id: "w2", text: "what you say when you leave" },
      { id: "w1", text: "a greeting" },
      { id: "w3", text: "a polite word" },
      { id: "w4", text: "an apology" },
    ],
  },
];

async function clickWhenEnabled(name: string | RegExp) {
  const button = screen.getByRole("button", { name });
  await waitFor(() => expect(button).toBeEnabled());
  fireEvent.click(button);
}

function renderRunner() {
  return render(
    <PracticeRunner
      lessonSlug="a1-greetings"
      lessonTitle="Greetings"
      questions={questions}
    />,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("PracticeRunner", () => {
  it("starts on the first question with one button per option", () => {
    renderRunner();

    expect(screen.getByText("Question 1 of 2")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "hello" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("group", { name: "hello" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("button")).toHaveLength(4);
    // No answer state before choosing.
    expect(screen.queryByText("Correct.")).not.toBeInTheDocument();
  });

  it("shows immediate feedback and names the correct option on a miss (AC 2/3)", async () => {
    submitPracticeAnswer.mockResolvedValue({
      correct: false,
      correctOptionId: "w1",
    });
    renderRunner();

    fireEvent.click(screen.getByRole("button", { name: "what you say when you leave" }));

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        /Not quite\. The correct answer is “a greeting”\./,
      ),
    );
    expect(screen.getByText("Correct answer")).toBeInTheDocument();
    expect(screen.getByText("Your answer")).toBeInTheDocument();
    expect(submitPracticeAnswer).toHaveBeenCalledWith({
      lessonSlug: "a1-greetings",
      wordId: "w1",
      chosenId: "w2",
    });
  });

  it("confirms a correct answer", async () => {
    submitPracticeAnswer.mockResolvedValue({
      correct: true,
      correctOptionId: "w1",
    });
    renderRunner();

    fireEvent.click(screen.getByRole("button", { name: "a greeting" }));

    expect(await screen.findByText("Correct.")).toBeInTheDocument();
  });

  it("does not reveal a correct answer before one is chosen", () => {
    renderRunner();
    expect(screen.queryByText("Correct answer")).not.toBeInTheDocument();
    expect(screen.queryByText(/Not quite/)).not.toBeInTheDocument();
  });

  it("finishes with a score and records the attempt (AC 4)", async () => {
    submitPracticeAnswer
      .mockResolvedValueOnce({ correct: true, correctOptionId: "w1" })
      .mockResolvedValueOnce({ correct: false, correctOptionId: "w2" });
    finishPractice.mockResolvedValue({ attemptId: "a1", score: 1, total: 2 });

    renderRunner();

    fireEvent.click(screen.getByRole("button", { name: "a greeting" }));
    await screen.findByText("Correct.");
    await clickWhenEnabled("Next question");

    expect(await screen.findByText("Question 2 of 2")).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "a greeting" }),
    );
    await screen.findByText(/Not quite/);
    await clickWhenEnabled("See my score");

    expect(await screen.findByText("Practice complete")).toBeInTheDocument();
    expect(screen.getByText(/1 of 2/)).toBeInTheDocument();
    expect(finishPractice).toHaveBeenCalledWith({
      lessonSlug: "a1-greetings",
      answers: [
        { wordId: "w1", chosenId: "w1" },
        { wordId: "w2", chosenId: "w1" },
      ],
    });
  });

  it("moves focus to the result heading, which survives the view swap (AC 6)", async () => {
    submitPracticeAnswer.mockResolvedValue({
      correct: true,
      correctOptionId: "w1",
    });
    finishPractice.mockResolvedValue({ attemptId: "a1", score: 1, total: 1 });
    render(
      <PracticeRunner
        lessonSlug="a1-greetings"
        lessonTitle="Greetings"
        questions={[questions[0]]}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "a greeting" }));
    await screen.findByText("Correct.");
    await clickWhenEnabled("See my score");

    const heading = await screen.findByRole("heading", {
      name: "Practice complete",
    });
    expect(heading).toHaveFocus();
  });

  it("offers a full reload to practise again, not a soft link that keeps state", async () => {
    submitPracticeAnswer.mockResolvedValue({
      correct: true,
      correctOptionId: "w1",
    });
    finishPractice.mockResolvedValue({ attemptId: "a1", score: 1, total: 1 });
    render(
      <PracticeRunner
        lessonSlug="a1-greetings"
        lessonTitle="Greetings"
        questions={[questions[0]]}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "a greeting" }));
    await screen.findByText("Correct.");
    await clickWhenEnabled("See my score");
    await screen.findByText("Practice complete");

    const again = screen.getByRole("link", { name: "Practise again" });
    expect(again).toHaveAttribute("href", "/lessons/a1-greetings/practice");
    // A plain anchor, not next/link: the client component's state (and the old
    // question set) has to be gone before the next attempt starts.
    expect(again.closest("[data-prefetch]")).toBeNull();
    expect(again.tagName).toBe("A");
  });

  it("announces feedback in a live region (AC 6)", async () => {
    submitPracticeAnswer.mockResolvedValue({
      correct: true,
      correctOptionId: "w1",
    });
    renderRunner();

    const status = document.querySelector('[role="status"]');
    expect(status).toHaveAttribute("aria-live", "polite");

    fireEvent.click(screen.getByRole("button", { name: "a greeting" }));
    await screen.findByText("Correct.");
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Correct."),
    );
  });

  it("has no serious or critical axe violations", async () => {
    const { container } = renderRunner();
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
