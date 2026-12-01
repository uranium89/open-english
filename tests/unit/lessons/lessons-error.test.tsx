import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import LessonsError from "@/app/lessons/error";

beforeEach(() => {
  // The boundary logs the error on purpose; keep test output clean.
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("LessonsError", () => {
  it("shows a retry state, not an empty level", () => {
    render(
      <LessonsError error={new Error("boom")} reset={vi.fn()} />,
    );

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText("The catalog could not load.")).toBeInTheDocument();
    expect(
      screen.getByText(
        "This is usually temporary. Try again, or come back in a moment.",
      ),
    ).toBeInTheDocument();
    // The failure must not be reported as an empty catalog.
    expect(screen.queryByText("The catalog is empty.")).not.toBeInTheDocument();
    expect(
      screen.queryByText("No lessons at A1 — Beginner."),
    ).not.toBeInTheDocument();
  });

  it("retries through the error boundary reset", () => {
    const reset = vi.fn();
    render(<LessonsError error={new Error("boom")} reset={reset} />);

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(reset).toHaveBeenCalledTimes(1);
  });

  it("does not print the error message to the user", () => {
    render(
      <LessonsError error={new Error("SQLITE_BUSY: database is locked")} reset={vi.fn()} />,
    );

    expect(screen.queryByText(/SQLITE_BUSY/)).not.toBeInTheDocument();
  });
});
