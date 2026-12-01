import { describe, expect, it } from "vitest";

import {
  passwordByteLength,
  signInSchema,
  signUpFormSchema,
  signUpSchema,
  toFieldErrors,
} from "@/server/auth/validation";

describe("email normalisation", () => {
  it("trims and lowercases", () => {
    const result = signUpSchema.safeParse({
      email: "  User.Name+Tag@Example.COM  ",
      password: "a-good-password",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe("user.name+tag@example.com");
    }
  });

  it("rejects an invalid email", () => {
    const result = signUpSchema.safeParse({
      email: "not-an-email",
      password: "a-good-password",
    });
    expect(result.success).toBe(false);
  });
});

describe("password boundaries", () => {
  const base = { email: "learner@example.com" };

  it("rejects 7 characters", () => {
    expect(signUpSchema.safeParse({ ...base, password: "1234567" }).success).toBe(
      false,
    );
  });

  it("accepts 8 characters and 72 bytes", () => {
    expect(signUpSchema.safeParse({ ...base, password: "12345678" }).success).toBe(
      true,
    );
    const seventyTwo = "a".repeat(72);
    expect(passwordByteLength(seventyTwo)).toBe(72);
    expect(signUpSchema.safeParse({ ...base, password: seventyTwo }).success).toBe(
      true,
    );
  });

  it("rejects 73 bytes and multi-byte passwords over 72 bytes", () => {
    expect(
      signUpSchema.safeParse({ ...base, password: "a".repeat(73) }).success,
    ).toBe(false);
    // 40 characters, but 80 UTF-8 bytes.
    expect(
      signUpSchema.safeParse({ ...base, password: "é".repeat(40) }).success,
    ).toBe(false);
  });

  it("rejects a password equal to the email", () => {
    const result = signUpSchema.safeParse({
      email: "learner@example.com",
      password: "learner@example.com",
    });
    expect(result.success).toBe(false);
  });
});

describe("name handling", () => {
  it("turns a whitespace-only name into null", () => {
    const result = signUpSchema.safeParse({
      email: "learner@example.com",
      password: "a-good-password",
      name: "   ",
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.name).toBeNull();
  });

  it("accepts a null name, which is what an untouched field sends", () => {
    const result = signUpSchema.safeParse({
      email: "learner@example.com",
      password: "a-good-password",
      name: null,
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.name).toBeNull();
  });

  it("accepts an absent name", () => {
    const result = signUpSchema.safeParse({
      email: "learner@example.com",
      password: "a-good-password",
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.name).toBeNull();
  });

  it("turns an empty string into null rather than storing it", () => {
    const result = signUpSchema.safeParse({
      email: "learner@example.com",
      password: "a-good-password",
      name: "",
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.name).toBeNull();
  });

  it("still rejects a name that is present but too long", () => {
    const result = signUpSchema.safeParse({
      email: "learner@example.com",
      password: "a-good-password",
      name: "a".repeat(101),
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(toFieldErrors(result.error).name).toBe("Name is too long");
    }
  });

  it("keeps a real name trimmed", () => {
    const result = signUpSchema.safeParse({
      email: "learner@example.com",
      password: "a-good-password",
      name: "  Ada  ",
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.name).toBe("Ada");
  });
});

describe("sign-up form schema", () => {
  it("reports a confirm-password mismatch on the confirm field", () => {
    const result = signUpFormSchema.safeParse({
      email: "learner@example.com",
      password: "a-good-password",
      confirmPassword: "different-password",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(toFieldErrors(result.error).confirmPassword).toBe(
        "Passwords do not match",
      );
    }
  });
});

describe("sign-in schema", () => {
  it("accepts an existing short password without the sign-up minimum", () => {
    expect(
      signInSchema.safeParse({ email: "a@b.co", password: "short" }).success,
    ).toBe(true);
  });

  it("rejects an empty password", () => {
    expect(
      signInSchema.safeParse({ email: "a@b.co", password: "" }).success,
    ).toBe(false);
  });
});
