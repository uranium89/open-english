# ADR-005: Auth session and password strategy for S-002

## Status
Proposed — 🔴 (touches login and personal data; depends on `UNKNOWN` guardrails). Approved auth method (email + password) and hosting (Vercel + managed Postgres) were decided by the PO on the stakeholder's "decide for me" (`ai-team/decisions/hosting-data-auth.md`). This ADR records the session and hashing choices needed to implement it. Reviewer adds a Challenge section before coding.

## Context
S-002 needs email/password sign up, log in and log out on Next.js 14 (App Router) with NextAuth and Prisma, SQLite in dev and Postgres in production. NextAuth v4's Credentials provider does not support database sessions, so the session mechanism and the password-hashing library must be chosen explicitly. The app will later store learning progress per user (S-006) and may gain email verification, magic links or SSO.

## Decision
1. **NextAuth v4** (`next-auth@4`) + **Credentials provider** + **`@auth/prisma-adapter`** for user persistence.
2. **JWT session strategy** (30-day maxAge), cookie httpOnly / `sameSite=lax` / `secure` in production. `session.user.id` and `session.user.email` exposed via the `session` callback.
3. **bcryptjs** (pure-JS bcrypt) at cost 12, in `src/server/auth/password.ts`. Passwords 8–72 bytes (bcrypt's limit), validated before hashing.
4. Prisma models follow NextAuth's standard schema plus `User.passwordHash`; **no Prisma enums** so the SQLite→Postgres switch stays a provider change only. `Session`/`Account`/`VerificationToken` are kept for forward compatibility even though JWT sessions do not use the `Session` table.
5. In-memory rate limiting (5 failures / 15 min per email+IP) as defence-in-depth, explicitly per instance.
6. Generic credential errors to avoid user enumeration.

## Alternatives considered
| Option | Why not (now) |
|---|---|
| Database sessions (`@auth/prisma-adapter` sessions) | Credentials provider cannot create DB sessions in NextAuth v4; would need a custom sign-in endpoint. Revocation benefits don't justify the extra surface for an MVP. |
| `bcrypt` (native) | Faster, but needs a native build toolchain; adds CI/Docker friction for a marginal gain on a low-traffic app. |
| `argon2` / `argon2id` | Strongest, but native module and tuning burden; revisit if a security review asks for it. |
| Magic link / OAuth only | Faster to build and no password storage, but rejected for MVP: no mail provider configured and the PO decided email+password. |
| Third-party auth (Auth0/Clerk/Supabase Auth) | Less code, but a new paid vendor and lock-in; contradicts the current hosting decision. |
| Stateless session in `localStorage` | XSS-exposed; rejected. |

## Consequences
- Logout clears the cookie but a copied JWT stays valid until expiry (30 days); no server-side revocation, no "log out everywhere", no instant ban. If that becomes a requirement, switch to DB sessions via a custom sign-in route (additive change; `Session` model already present).
- bcryptjs is CPU-bound in JS: cost 12 is ~100–250 ms per hash, acceptable for auth endpoints; a burst of sign-ins needs the rate limit and, later, per-route concurrency care.
- JWT holds only id/email/name — keep it small; fetch fresh user data from Prisma where correctness matters (e.g. progress ownership checks).
- `NEXTAUTH_SECRET` and `NEXTAUTH_URL` become required env vars in every environment; `.env.example` documents them.
- Changing password hashing later requires a rehash-on-login path; the `verifyPassword` helper is the single place to extend.
- The 72-byte password rule is user-visible and must be stated in the form hint (`ui-spec.md`).

## Challenge (reviewer)
To be filled by the reviewer before implementation: enumerate how JWT replay, per-instance rate limiting, sign-up email enumeration, bcrypt cost/DoS, and the SQLite→Postgres migration could fail in practice.

## Implementation update (2026-12-01)
Decision 1 changed from `next-auth@4` to **`next-auth@5.0.0-beta.32`** (Auth.js). Reason: v4.24.13 pulls `@auth/core@0.34.3`, which has 2 critical advisories with no fixed v4 release, and the project moved to Next 16 + React 19 (DEC-001). v5 uses patched `@auth/core@0.41.3` and supports Next 16. Credentials provider, Prisma adapter, JWT sessions (30 days), bcryptjs cost 12 and the generic-error rule are unchanged. Needs architect/PO ratification; details in `ai-team/stories/S-002-auth/impl-notes.md`.

## Ratification (PO, 2026-12-01)
ADR-005 deviation ratified: implemented with next-auth 5.0.0-beta.32 (Auth.js) instead of v4 to avoid 2 critical @auth/core advisories in v4. Credentials + Prisma + JWT design unchanged.
