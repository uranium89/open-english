import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth", () => ({
  auth: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
}));

import { auth } from "@/lib/auth";
import { requireLessonUser, signInUrlFor } from "@/server/lessons/session";

const mockedAuth = auth as unknown as ReturnType<typeof vi.fn>;

describe("signInUrlFor", () => {
  it("returns to the lesson after sign-in", () => {
    expect(signInUrlFor("/lessons/a1-greetings-and-introductions")).toBe(
      "/auth/sign-in?callbackUrl=%2Flessons%2Fa1-greetings-and-introductions",
    );
  });
});

describe("requireLessonUser", () => {
  it("returns the session user id when signed in", async () => {
    mockedAuth.mockResolvedValue({
      user: { id: "user-1" },
      expires: new Date().toISOString(),
    });

    await expect(requireLessonUser("/lessons/a1-numbers")).resolves.toBe("user-1");
  });

  it("redirects to sign-in with the lesson as the return path when signed out", async () => {
    mockedAuth.mockResolvedValue(null);

    await expect(requireLessonUser("/lessons/a1-numbers")).rejects.toThrow(
      "REDIRECT:/auth/sign-in?callbackUrl=%2Flessons%2Fa1-numbers",
    );
  });

  it("treats a session without a user id as signed out", async () => {
    mockedAuth.mockResolvedValue({ user: {}, expires: "" });

    await expect(requireLessonUser("/lessons/a1-numbers")).rejects.toThrow(
      /REDIRECT:\/auth\/sign-in/,
    );
  });
});
