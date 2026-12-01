import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findUnique: vi.fn(),
  verifyPassword: vi.fn(),
  compareDummyPassword: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  prisma: { user: { findUnique: mocks.findUnique } },
}));

vi.mock("@/server/auth/password", () => ({
  verifyPassword: mocks.verifyPassword,
  compareDummyPassword: mocks.compareDummyPassword,
}));

import { authorizeCredentials } from "@/server/auth/authorize";
import { authRateLimiter } from "@/server/auth/rate-limit";

const user = {
  id: "user_1",
  email: "learner@example.com",
  name: "Ada",
  passwordHash: "$2b$12$stored",
};

function request(ip = "203.0.113.7") {
  return new Request("http://localhost/api/auth/callback/credentials", {
    headers: { "x-forwarded-for": ip },
  });
}

beforeEach(() => {
  authRateLimiter.clear();
  vi.clearAllMocks();
  mocks.compareDummyPassword.mockResolvedValue(undefined);
});

describe("authorizeCredentials", () => {
  it("returns the user for valid credentials", async () => {
    mocks.findUnique.mockResolvedValue(user);
    mocks.verifyPassword.mockResolvedValue(true);

    const result = await authorizeCredentials(
      { email: "Learner@Example.com", password: "a-good-password" },
      request(),
    );

    expect(result).toEqual({ id: "user_1", email: user.email, name: "Ada" });
    expect(mocks.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { email: "learner@example.com" } }),
    );
  });

  it("returns null for an unknown email but still runs a dummy hash", async () => {
    mocks.findUnique.mockResolvedValue(null);

    const result = await authorizeCredentials(
      { email: "nobody@example.com", password: "a-good-password" },
      request(),
    );

    expect(result).toBeNull();
    expect(mocks.compareDummyPassword).toHaveBeenCalledTimes(1);
    expect(mocks.verifyPassword).not.toHaveBeenCalled();
  });

  it("returns null for a wrong password", async () => {
    mocks.findUnique.mockResolvedValue(user);
    mocks.verifyPassword.mockResolvedValue(false);

    const result = await authorizeCredentials(
      { email: user.email, password: "wrong-password" },
      request(),
    );

    expect(result).toBeNull();
  });

  it("returns null for malformed input without touching the database", async () => {
    const result = await authorizeCredentials(
      { email: "not-an-email", password: "" },
      request(),
    );

    expect(result).toBeNull();
    expect(mocks.findUnique).not.toHaveBeenCalled();
  });

  it("blocks the sixth attempt after five failures", async () => {
    mocks.findUnique.mockResolvedValue(user);
    mocks.verifyPassword.mockResolvedValue(false);

    for (let attempt = 0; attempt < 5; attempt += 1) {
      await authorizeCredentials(
        { email: user.email, password: "wrong-password" },
        request(),
      );
    }
    expect(mocks.findUnique).toHaveBeenCalledTimes(5);

    const blocked = await authorizeCredentials(
      { email: user.email, password: "wrong-password" },
      request(),
    );

    expect(blocked).toBeNull();
    expect(mocks.findUnique).toHaveBeenCalledTimes(5);
  });

  it("clears the failure count after a successful login", async () => {
    mocks.findUnique.mockResolvedValue(user);
    mocks.verifyPassword.mockResolvedValue(false);
    for (let attempt = 0; attempt < 4; attempt += 1) {
      await authorizeCredentials(
        { email: user.email, password: "wrong-password" },
        request(),
      );
    }

    mocks.verifyPassword.mockResolvedValue(true);
    await authorizeCredentials(
      { email: user.email, password: "a-good-password" },
      request(),
    );

    expect(
      authRateLimiter.check(`signin:${user.email}|203.0.113.7`).allowed,
    ).toBe(true);
  });
});
