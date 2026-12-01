"use server";

import { headers } from "next/headers";

import { prisma } from "@/lib/db";
import { getClientIp } from "@/server/auth/client-ip";
import { hashPassword } from "@/server/auth/password";
import { authRateLimiter } from "@/server/auth/rate-limit";
import {
  signUpSchema,
  toFieldErrors,
  type FieldErrors,
} from "@/server/auth/validation";

export type CreateAccountResult =
  | { ok: true }
  | {
      ok: false;
      error: "invalid_input" | "email_taken" | "rate_limited" | "server_error";
      fieldErrors?: FieldErrors;
      retryAfterSeconds?: number;
    };

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

/**
 * Creates an account. The client then calls `signIn("credentials")` so the new
 * user lands logged in (AC1). Passwords are hashed before storage and never
 * logged; `confirmPassword` is client-only and ignored here.
 */
export async function createAccount(input: unknown): Promise<CreateAccountResult> {
  const ip = getClientIp(await headers());
  const limit = authRateLimiter.consume(`signup:${ip}`);
  if (!limit.allowed) {
    return {
      ok: false,
      error: "rate_limited",
      retryAfterSeconds: limit.retryAfterSeconds,
    };
  }

  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "invalid_input",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  const { email, password, name } = parsed.data;

  try {
    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existing) {
      return { ok: false, error: "email_taken" };
    }

    const passwordHash = await hashPassword(password);
    await prisma.user.create({
      data: { email, name: name ?? null, passwordHash },
    });
    return { ok: true };
  } catch (error) {
    // Unique index also guards the check-then-create race.
    if (isUniqueConstraintError(error)) {
      return { ok: false, error: "email_taken" };
    }
    console.error(
      "createAccount failed",
      error instanceof Error ? error.message : "unknown error",
    );
    return { ok: false, error: "server_error" };
  }
}
