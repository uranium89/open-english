import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findUnique: vi.fn(),
  create: vi.fn(),
  hashPassword: vi.fn(),
  headers: vi.fn(),
}));

vi.mock("next/headers", () => ({ headers: mocks.headers }));
vi.mock("@/lib/db", () => ({
  prisma: { user: { findUnique: mocks.findUnique, create: mocks.create } },
}));
vi.mock("@/server/auth/password", () => ({
  hashPassword: mocks.hashPassword,
}));

import { createAccount } from "@/server/auth/sign-up";
import { authRateLimiter } from "@/server/auth/rate-limit";

const PASSWORD = "super-secret-pass";

function withIp(ip: string) {
  mocks.headers.mockResolvedValue(new Headers({ "x-forwarded-for": ip }));
}

beforeEach(() => {
  authRateLimiter.clear();
  vi.clearAllMocks();
  withIp("198.51.100.4");
  mocks.hashPassword.mockResolvedValue("$2b$12$stored-hash");
});

describe("createAccount", () => {
  it("creates an account with a normalised email and hashed password", async () => {
    mocks.findUnique.mockResolvedValue(null);
    mocks.create.mockResolvedValue({ id: "new" });

    const result = await createAccount({
      email: "  New.Learner@Example.COM ",
      password: PASSWORD,
      name: "  Ada  ",
    });

    expect(result).toEqual({ ok: true });
    expect(mocks.hashPassword).toHaveBeenCalledWith(PASSWORD);
    expect(mocks.create).toHaveBeenCalledWith({
      data: {
        email: "new.learner@example.com",
        name: "Ada",
        passwordHash: "$2b$12$stored-hash",
      },
    });
  });

  it("stores a whitespace-only name as null", async () => {
    mocks.findUnique.mockResolvedValue(null);
    mocks.create.mockResolvedValue({ id: "new" });

    await createAccount({
      email: "learner@example.com",
      password: PASSWORD,
      name: "   ",
    });

    expect(mocks.create.mock.calls[0][0].data.name).toBeNull();
  });

  it.each([
    ["null", null],
    ["undefined (field omitted)", undefined],
    ["an empty string", ""],
  ])("creates an account when the name is %s", async (_label, name) => {
    mocks.findUnique.mockResolvedValue(null);
    mocks.create.mockResolvedValue({ id: "new" });

    const payload: Record<string, unknown> = {
      email: "learner@example.com",
      password: PASSWORD,
    };
    if (name !== undefined) payload.name = name;

    const result = await createAccount(payload);

    expect(result).toEqual({ ok: true });
    expect(mocks.create).toHaveBeenCalledTimes(1);
    expect(mocks.create.mock.calls[0][0].data.name).toBeNull();
  });

  it("still rejects a too-long name and creates nothing", async () => {
    const result = await createAccount({
      email: "learner@example.com",
      password: PASSWORD,
      name: "a".repeat(101),
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe("invalid_input");
      expect(result.fieldErrors?.name).toBe("Name is too long");
    }
    expect(mocks.findUnique).not.toHaveBeenCalled();
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("returns email_taken for an existing email in different case (AC duplicate)", async () => {
    mocks.findUnique.mockResolvedValue({ id: "existing" });

    const result = await createAccount({
      email: "LEARNER@Example.com",
      password: PASSWORD,
    });

    expect(result).toEqual({ ok: false, error: "email_taken" });
    expect(mocks.findUnique).toHaveBeenCalledWith({
      where: { email: "learner@example.com" },
      select: { id: true },
    });
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("maps a Prisma P2002 race to email_taken", async () => {
    mocks.findUnique.mockResolvedValue(null);
    mocks.create.mockRejectedValue({ code: "P2002" });

    const result = await createAccount({
      email: "learner@example.com",
      password: PASSWORD,
    });

    expect(result).toEqual({ ok: false, error: "email_taken" });
  });

  it("rejects invalid input without touching the database", async () => {
    const result = await createAccount({
      email: "learner@example.com",
      password: "short",
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe("invalid_input");
      expect(result.fieldErrors?.password).toBeTruthy();
    }
    expect(mocks.findUnique).not.toHaveBeenCalled();
  });

  it("rate-limits repeated sign-up attempts", async () => {
    mocks.findUnique.mockResolvedValue(null);
    mocks.create.mockResolvedValue({ id: "new" });

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const result = await createAccount({
        email: `learner${attempt}@example.com`,
        password: PASSWORD,
      });
      expect(result).toEqual({ ok: true });
    }

    const blocked = await createAccount({
      email: "learner6@example.com",
      password: PASSWORD,
    });
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) {
      expect(blocked.error).toBe("rate_limited");
      expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    }
    expect(mocks.create).toHaveBeenCalledTimes(5);
  });

  it("returns server_error without logging the password", async () => {
    mocks.findUnique.mockResolvedValue(null);
    mocks.create.mockRejectedValue(new Error("database unavailable"));
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);

    const result = await createAccount({
      email: "learner@example.com",
      password: PASSWORD,
    });

    expect(result).toEqual({ ok: false, error: "server_error" });
    const logged = consoleError.mock.calls.flat().join(" ");
    expect(logged).not.toContain(PASSWORD);
    consoleError.mockRestore();
  });
});
