"use server";

import { emailSchema } from "@/server/auth/validation";
import { authRateLimiter } from "@/server/auth/rate-limit";
import { getClientIp } from "@/server/auth/client-ip";
import { headers } from "next/headers";

export type LoginGate = {
  allowed: boolean;
  retryAfterSeconds: number;
};

/**
 * Lets the sign-in form show a rate-limit message before calling NextAuth.
 * `authorize` enforces the same limiter, so this check is UX only and not a
 * security boundary. It never touches the database, so it cannot leak whether
 * an account exists.
 */
export async function checkLoginAllowed(email: string): Promise<LoginGate> {
  const parsed = emailSchema.safeParse(email);
  if (!parsed.success) return { allowed: true, retryAfterSeconds: 0 };

  const ip = getClientIp(await headers());
  const result = authRateLimiter.check(`signin:${parsed.data}|${ip}`);
  return {
    allowed: result.allowed,
    retryAfterSeconds: result.retryAfterSeconds,
  };
}
