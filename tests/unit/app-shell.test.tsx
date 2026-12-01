import { render, screen } from "@testing-library/react";
import axe from "axe-core";
import { describe, expect, it, vi } from "vitest";

vi.mock("next-auth/react", () => ({
  useSession: () => ({ data: null, status: "unauthenticated" }),
  signOut: vi.fn(),
}));

import { AppShell } from "@/components/layout/app-shell";

describe("AppShell", () => {
  it("renders the base landmarks and primary navigation", () => {
    render(
      <AppShell>
        <h1>Test page</h1>
      </AppShell>,
    );

    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "Main" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "Test page" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Lessons" })).toBeInTheDocument();
  });

  it("has no serious or critical axe violations", async () => {
    render(
      <AppShell>
        <h1>Test page</h1>
        <p>Body copy for the accessibility scan.</p>
      </AppShell>,
    );

    // jsdom has no layout engine, so colour-contrast cannot be evaluated.
    // Contrast is covered by the token contract and manual/e2e checks.
    const results = await axe.run(document.body, {
      rules: { "color-contrast": { enabled: false } },
    });
    const seriousOrCritical = results.violations.filter(
      (violation) =>
        violation.impact === "serious" || violation.impact === "critical",
    );

    expect(seriousOrCritical).toEqual([]);
  });
});
