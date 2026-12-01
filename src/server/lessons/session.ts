import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";

/** Sign-in URL that returns the learner to `path` afterwards. */
export function signInUrlFor(path: string): string {
  return `/auth/sign-in?callbackUrl=${encodeURIComponent(path)}`;
}

/**
 * Resolves the session user for a lesson page or action.
 *
 * Signed out means a redirect to sign-in with the lesson as `callbackUrl`, not
 * a read-only mode. The returned id is the only user id the progress module is
 * ever given for a request.
 */
export async function requireLessonUser(callbackPath: string): Promise<string> {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) redirect(signInUrlFor(callbackPath));

  return userId;
}
