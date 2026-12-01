import { prisma } from "@/lib/db";
import { getClientIp } from "@/server/auth/client-ip";
import {
  compareDummyPassword,
  verifyPassword,
} from "@/server/auth/password";
import { authRateLimiter } from "@/server/auth/rate-limit";
import { signInSchema } from "@/server/auth/validation";

export type AuthenticatedUser = {
  id: string;
  email: string;
  name: string | null;
};

/**
 * NextAuth Credentials `authorize` implementation, kept separate so it can be
 * unit tested without booting NextAuth.
 *
 * Returns null for every failure. Callers show one generic error, so no caller
 * can tell an unknown email from a wrong password.
 */
export async function authorizeCredentials(
  credentials: Partial<Record<string, unknown>> | undefined,
  request?: Request,
): Promise<AuthenticatedUser | null> {
  const parsed = signInSchema.safeParse(credentials);
  if (!parsed.success) return null;

  const { email, password } = parsed.data;
  const ip = getClientIp(request?.headers);
  const key = `signin:${email}|${ip}`;

  if (!authRateLimiter.check(key).allowed) {
    return null;
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, name: true, passwordHash: true },
    });

    if (!user) {
      // Constant-ish time: unknown emails still pay for a bcrypt compare.
      await compareDummyPassword(password);
      authRateLimiter.recordFailure(key);
      return null;
    }

    const passwordMatches = await verifyPassword(password, user.passwordHash);
    if (!passwordMatches) {
      authRateLimiter.recordFailure(key);
      return null;
    }

    authRateLimiter.reset(key);
    return { id: user.id, email: user.email, name: user.name };
  } catch (error) {
    // Never log credentials or the payload.
    console.error(
      "authorize failed",
      error instanceof Error ? error.message : "unknown error",
    );
    return null;
  }
}
