import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIES = [
  "authjs.session-token",
  "__Secure-authjs.session-token",
  "next-auth.session-token",
  "__Secure-next-auth.session-token",
];

/**
 * Gate protected routes for signed-out browsers.
 *
 * Next 16 renamed the `middleware` convention to `proxy`; this file is the
 * same check under the new name. It checks for the presence of a session
 * cookie only and does not verify the JWT (the dashboard and other server code
 * call `auth()` for that). A forged cookie gets past this check but fails the
 * real session lookup, so nothing is exposed. Staying edge-safe avoids
 * bundling Prisma here.
 */
export function proxy(request: NextRequest) {
  const hasSession = SESSION_COOKIES.some((name) =>
    request.cookies.get(name),
  );

  if (hasSession) return NextResponse.next();

  const signInUrl = new URL("/auth/sign-in", request.url);
  const target = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  signInUrl.searchParams.set("callbackUrl", target);
  return NextResponse.redirect(signInUrl);
}

export const config = {
  matcher: ["/dashboard/:path*", "/progress/:path*"],
};
