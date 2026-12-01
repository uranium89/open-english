import { describe, expect, it } from "vitest";

import {
  BCRYPT_COST,
  compareDummyPassword,
  hashPassword,
  verifyPassword,
} from "@/server/auth/password";

describe("password hashing", () => {
  it("round-trips a password", async () => {
    const hash = await hashPassword("correct horse battery staple");
    await expect(
      verifyPassword("correct horse battery staple", hash),
    ).resolves.toBe(true);
  });

  it("rejects a wrong password", async () => {
    const hash = await hashPassword("correct horse battery staple");
    await expect(verifyPassword("wrong password", hash)).resolves.toBe(false);
  });

  it("stores a cost-12 bcrypt hash, not the plaintext", async () => {
    const password = "correct horse battery staple";
    const hash = await hashPassword(password);
    expect(hash).not.toBe(password);
    expect(hash.startsWith(`$2b$${BCRYPT_COST}$`)).toBe(true);
    expect(BCRYPT_COST).toBe(12);
  });

  it("has a valid dummy hash that never matches", async () => {
    await expect(compareDummyPassword("anything")).resolves.toBeUndefined();
    await expect(compareDummyPassword("")).resolves.toBeUndefined();
  });
});
