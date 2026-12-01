# S-002 Implementation Notes — Auth (sign up, log in, log out)

**Status:** Implemented and verified. Lint, typecheck, tests and production build pass; live HTTP smoke of login/session/logout passes. QA + security sign-off pending.
**Date:** 2026-12-01
**Owner:** Tech Lead

## What was built

Email/password sign-up, sign-in and sign-out using NextAuth Credentials + Prisma + bcryptjs, an in-memory rate limiter, protected-route gating, session-aware header, and unit tests for the security acceptance criteria.

### Key implementation choice: Auth.js v5 (deviation from ADR-005)

ADR-005 pins NextAuth **v4**, but `next-auth@4.24.13` depends on `@auth/core@0.34.3`, which has **2 critical advisories** (email homoglyph `@` bypass; uncaught exception on malformed Bearer headers) and no fixed v4 release. The project also moved to **Next 16 + React 19** (DEC-001). This implementation uses **`next-auth@5.0.0-beta.32`** (Auth.js), which depends on patched `@auth/core@0.41.3` and declares Next 16 / React 19 support. The credentials + Prisma adapter + JWT architecture from the ADR is unchanged; only the package major changes. An implementation note was added to `ai-team/adr/ADR-005-auth-session-and-password.md`; the architect/PO should ratify it.

### Files

| File | Purpose |
| --- | --- |
| `prisma/schema.prisma` | User (+`passwordHash`, `image`), Account, Session, VerificationToken; no enums |
| `prisma/migrations/20261201025332_init_auth/` | Initial auth migration (SQLite dev) |
| `src/lib/db.ts` | Prisma client singleton |
| `src/lib/auth.ts` | Auth.js config: Prisma adapter, Credentials, JWT (30 days), session/jwt callbacks |
| `src/lib/safe-callback.ts` | Same-origin `callbackUrl` guard |
| `src/server/auth/password.ts` | bcryptjs cost 12, verify, dummy-hash compare |
| `src/server/auth/validation.ts` | zod email/password/name rules, sign-up + sign-in schemas |
| `src/server/auth/rate-limit.ts` | In-memory fixed-window limiter (5 / 15 min), injectable clock |
| `src/server/auth/client-ip.ts` | `x-forwarded-for` / `x-real-ip` parsing |
| `src/server/auth/authorize.ts` | Credentials `authorize` logic (generic failures, dummy compare, limiter) |
| `src/server/auth/sign-up.ts` | `createAccount` server action (rate limit, normalise, hash, P2002 mapping) |
| `src/server/auth/login-gate.ts` | UX-only pre-check so the form can show a rate-limit message |
| `src/app/api/auth/[...nextauth]/route.ts` | Auth handlers |
| `src/app/(auth)/auth/sign-in/page.tsx`, `.../sign-up/page.tsx` | Auth pages (redirect signed-in users) |
| `src/components/auth/sign-in-form.tsx`, `sign-up-form.tsx`, `password-input.tsx` | Accessible forms (react-hook-form + zod) |
| `src/components/layout/user-menu.tsx` | Signed-in email + Log out; Log in / Sign up otherwise |
| `src/components/providers.tsx`, `src/app/layout.tsx` | `SessionProvider` wiring |
| `src/app/dashboard/page.tsx` | Minimal authenticated placeholder showing the session email |
| `src/proxy.ts` | Protected-route gate for `/dashboard`, `/progress` (Next 16 `proxy` convention, renamed from `middleware`) |
| `src/app/(auth)/...`, `next.config.mjs` | Canonical `/auth/*` routes; `/login` and `/signup` redirect there per ui-spec |
| `.env.example` | Documented `DATABASE_URL`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL` |
| `tests/unit/auth/*.test.ts(x)` | Password, validation, rate limit, callback, authorize, sign-up, forms + axe |
| `tests/setup.ts` | jest-dom + RTL cleanup |

`.env` and `prisma/dev.db*` are gitignored; `.env.example` is tracked.

## Verification results

Node 22.14.0 / npm 10.9.2.

| Gate | Command | Result |
| --- | --- | --- |
| Lint + types | `npm run lint` (`eslint . && tsc --noEmit`) | ✅ clean |
| Unit tests | `npm run test` (Vitest 4) | ✅ 8 files, **45 tests passed** |
| Production build | `npm run build` | ✅ compiled; `/`, auth pages, dashboard, auth API route built |
| Live login/session/logout | `next start` + curl with cookie jar | ✅ see below |
| Dependency audit | `npm audit` | ⚠️ 4 high, all dev-only Prisma CLI; **0 critical**, runtime deps clean |

Live HTTP smoke (seeded a user with a cost-12 hash, then used the real endpoints):
- Login `POST /api/auth/callback/credentials` → 302; `/api/auth/session` returns `{ user: { id, email, name } }` (30-day expiry).
- `/dashboard` with the session cookie → 200 and renders the user's email.
- `/api/auth/signout` → session becomes `null`; `/dashboard` → 307 to `/auth/sign-in?callbackUrl=%2Fdashboard`.
- Wrong password → no session.
- Login without a CSRF token → no session (NextAuth CSRF enforced).
- Login with `callbackUrl=https://evil.example/steal` → redirects to the app's own origin, not the external site.
- Cookie (dev, HTTP): `HttpOnly; SameSite=Lax; Path=/; Expires` +30 days. `Secure`/`__Secure-` prefix is applied by Auth.js over HTTPS in production.

## Security acceptance criteria (threat model)

| # | Criterion | Status / evidence |
| --- | --- | --- |
| 1 | One generic error; dummy compare for unknown email | ✅ `authorize.ts`; unit tests assert dummy compare runs and generic `CredentialsSignin` path |
| 2 | 5 failures → blocked; reset on success / window | ✅ `rate-limit.test.ts`, `authorize.test.ts` |
| 3 | HttpOnly, SameSite=Lax, 30 days, secure in prod, no localStorage/URL token | ✅ live cookie header; no token in client storage |
| 4 | No password/hash/token in logs, errors, analytics, URLs | ✅ logging uses `Error.message` only; test asserts password absent from logs |
| 5 | bcrypt cost 12; 8–72 bytes; password ≠ email | ✅ `password.test.ts`, `validation.test.ts` |
| 6 | `NEXTAUTH_SECRET` required, secrets not committed | ✅ explicit secret wiring, `.env` ignored, `.env.example`; missing secret fails at first auth request in production (not process boot) |
| 7 | Open redirect blocked | ✅ `safe-callback.test.ts` + live external callback test |
| 8 | Duplicate email (case/space) → `email_taken`; P2002 mapped | ✅ `sign-up.test.ts` |
| 9 | Sign-up and sign-in rate-limited | ✅ `sign-up.test.ts`, `authorize.test.ts` |
| 10 | Axe on auth pages: no serious/critical | ✅ unit axe on both forms (colour-contrast disabled in jsdom); full-page browser scan not run |
| 11 | Out-of-scope items not implemented | ✅ no reset, verification, 2FA, deletion, roles |

## Deviations and notes

- **Auth.js v5 beta** instead of v4 (security + Next 16), see above.
- **`proxy.ts`** replaces `middleware.ts` because Next 16 deprecates the middleware filename. The gate checks session-cookie presence only; real verification happens in `auth()` on the server. A forged cookie gets past the gate but not past the dashboard's session check.
- **Auth route naming:** canonical paths are `/auth/sign-in` and `/auth/sign-up` (used by the spec's proxy redirect); `/login` and `/signup` from ui-spec redirect to them.
- **Rate limiting:** `recordFailure` blocks the 6th login after 5 failures; `consume` allows 5 sign-up requests then rejects the 6th. Per-process only, as specified.
- **Sign-up reveals `email_taken`** (field message) — the spec's deliberate UX trade-off, documented in the threat model.
- **Pre-check for rate limit** is a server action used only for the form message; `authorize` enforces the limiter independently.
- **No shadcn `Form` wrapper**: react-hook-form + zod are wired directly with shadcn Input/Label and `aria-describedby`, which keeps the accessibility behaviour explicit.

## Not done / follow-ups

- **E2E and visual checks not run**: Playwright is installed and Chromium was used for S-001 screenshots, but no auth e2e spec was added/run here. The smoke test covers the same flows over HTTP. Add `tests/e2e/auth.spec.ts` for QA (spec already lists the cases).
- **gitleaks / semgrep / osv-scanner** still not installed; run in CI.
- **4 high advisories** are in the Prisma CLI tree (`prisma` → `@prisma/config` → `effect`, `deepmerge-ts`); `prisma` is a devDependency and absent from `npm ls --omit=dev`. Monitor for a Prisma patch.
- **`next build` uses `.env`** for `NEXTAUTH_SECRET` locally; CI/production must inject it.
- Nothing was committed or pushed; left for the orchestrator.
