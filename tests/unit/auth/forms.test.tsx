import { fireEvent, render, screen } from "@testing-library/react";
import axe from "axe-core";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next-auth/react", () => ({
  signIn: vi.fn(),
  signOut: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("@/server/auth/sign-up", () => ({ createAccount: vi.fn() }));
vi.mock("@/server/auth/login-gate", () => ({
  checkLoginAllowed: vi.fn(),
}));

import { SignInForm } from "@/components/auth/sign-in-form";
import { SignUpForm } from "@/components/auth/sign-up-form";

async function seriousViolations(container: HTMLElement) {
  const results = await axe.run(container, {
    rules: { "color-contrast": { enabled: false } },
  });
  return results.violations.filter(
    (violation) =>
      violation.impact === "serious" || violation.impact === "critical",
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("SignInForm", () => {
  it("renders labelled fields and no serious/critical axe violations", async () => {
    const { container } = render(<SignInForm callbackUrl="/dashboard" />);

    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Log in" }),
    ).toBeInTheDocument();

    expect(await seriousViolations(container)).toEqual([]);
  });

  it("shows field errors on empty submit", async () => {
    render(<SignInForm callbackUrl="/dashboard" />);

    fireEvent.submit(
      screen.getByRole("button", { name: "Log in" }).closest("form")!,
    );

    expect(await screen.findByText("Email is required")).toBeInTheDocument();
    expect(await screen.findByText("Password is required")).toBeInTheDocument();
  });

  it("toggles password visibility with aria-pressed", () => {
    render(<SignInForm callbackUrl="/dashboard" />);

    const toggle = screen.getByRole("button", { name: "Show password" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(toggle);

    expect(
      screen.getByRole("button", { name: "Hide password" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "text");
  });
});

describe("SignUpForm", () => {
  it("renders labelled fields and no serious/critical axe violations", async () => {
    const { container } = render(<SignUpForm callbackUrl="/dashboard" />);

    expect(screen.getByLabelText(/Name/)).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(screen.getByLabelText("Confirm password")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Create account" }),
    ).toBeInTheDocument();

    expect(await seriousViolations(container)).toEqual([]);
  });

  it("reports mismatched passwords on the confirm field", async () => {
    render(<SignUpForm callbackUrl="/dashboard" />);

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "learner@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "a-good-password" },
    });
    fireEvent.change(screen.getByLabelText("Confirm password"), {
      target: { value: "different-password" },
    });
    fireEvent.submit(
      screen.getByRole("button", { name: "Create account" }).closest("form")!,
    );

    expect(
      await screen.findByText("Passwords do not match"),
    ).toBeInTheDocument();
  });
});
