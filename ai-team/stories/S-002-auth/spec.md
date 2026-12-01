# Spec: S-002 Auth — email/password sign up, log in, log out

Status: Ready for implementation (coding gated — see "Gate and prerequisites")
Risk level: 🔴 — touches login/permissions and personal data (email), and depends on the `UNKNOWN` guardrails (data, auth, hosting). Decision already taken by the PO on the stakeholder's "decide for me": email + password, Vercel + managed Postgres + NextAuth. Recorded in `ai-team/decisions/hosting-data-auth.md`.

Story: `story.md` — sign up (logged in immediately), log in, log out, invalid credentials show an error and create no session.

## Gate and prerequisites
Coding does **not** start until all of these are true; this spec alone is the deliverable for now.
1. **S-001 Design foundation is Done** (UI story ordering rule, sprint plan §Ordered stories). Until then no `src/` code for this story.
2. `ui-spec.md` for the auth screens exists (ui-designer) — sign-up, sign-in, signed-in header state, error/loading states, mobile + desktop.
3. `threat-model.md` for this story exists (devsecops), with any extra security acceptance criteria. Expected focus: credential stuffing, user enumeration, session fixation, password reset abuse, personal-data retention.
4. ADR-005 is reviewed (it is the architecture change for this story).

Blocked-tooling note: this host has **no `node`/`npm`**, so scaffolding, `prisma generate`, build, lint, unit tests, e2e and screenshots cannot run here. The implementing environment must have Node 20+ and npm. Recorded as a gap in `ai-team/RISKS.md` and the sprint plan; the coder must report it, not skip gates silently.

## Architecture decisions used
- NextAuth **v4** (`next-auth@4`) with the **Credentials** provider + `@auth/prisma-adapter`, **JWT session strategy** (Credentials requires it). Details and trade-offs: `ai-team/adr/ADR-005-auth-session-and-password.md`.
- Passwords: **bcryptjs**, cost 12. Never store or log plaintext; no password in logs, errors, analytics or URLs.
- Prisma is the single data layer; SQLite for local dev, Postgres in production.

## Prisma schema (create/change)
`prisma/schema.prisma` — add NextAuth models plus `passwordHash`. **No Prisma `enum`s** (SQLite does not support them; keeps dev→prod switch clean). Validate finite value sets (e.g. level) in zod instead.

```prisma
model User {
  id            String    @id @default(cuid())
  email         String    @unique
  name          String?
  passwordHash  String
  emailVerified DateTime?
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  accounts      Account[]
  sessions      Session[] // unused with JWT strategy; kept for a future switch to DB sessions
}

model Account {
  id                String  @id @default(cuid())
  userId            String
  type              String
  provider          String
  providerAccountId String
  refresh_token     String?
  access_token      String?
  expires_at        Int?
  token_type        String?
  scope             String?
  id_token          String?
  session_state     String?
  user              User    @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([provider, providerAccountId])
}

model Session {
  id           String   @id @default(cuid())
  sessionToken String   @unique
  userId       String
  expires      DateTime
  user         User     @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model VerificationToken {
  identifier String
  token      String   @unique
  expires    DateTime

  @@unique([identifier, token])
}
```

Migration: `npx prisma migrate dev --name init-auth`. Dev DB file (`prisma/dev.db`) stays out of git; `.env` is not committed — add `.env.example` with `DATABASE_URL="file:./dev.db"`, `NEXTAUTH_SECRET=""`, `NEXTAUTH_URL="http://localhost:3000"`.

Prod switch (documented, run once before first deploy): change `provider` to `"postgresql"`, point `DATABASE_URL` at the managed Postgres, `npx prisma migrate deploy`. No other schema change needed because nothing is SQLite-specific.

## Files
- `prisma/schema.prisma` (change: models above)
- `src/lib/db.ts` (create: Prisma client singleton, dev-safe)
- `src/lib/auth.ts` (create: NextAuth options — adapter, Credentials provider, `authorize`, JWT/session callbacks, pages)
- `src/app/api/auth/[...nextauth]/route.ts` (create: handler)
- `src/server/auth/password.ts` (create: `hashPassword`, `verifyPassword`, dummy-hash compare helper)
- `src/server/auth/validation.ts` (create: zod schemas shared by client + server)
- `src/server/auth/sign-up.ts` (create: `"use server"` server action `createAccount`)
- `src/server/auth/rate-limit.ts` (create: in-memory limiter)
- `src/app/(auth)/sign-up/page.tsx`, `src/app/(auth)/sign-in/page.tsx` (create, per `ui-spec.md`)
- `src/components/auth/sign-up-form.tsx`, `sign-in-form.tsx` (create, shadcn `Form` + react-hook-form + zod)
- `src/components/layout/user-menu.tsx` (create: signed-in name/email + "Log out"; replace static header area in `AppShell`)
- `src/middleware.ts` (create: protect `/dashboard`, `/progress`)
- `src/app/dashboard/page.tsx` (create: minimal placeholder — real dashboard is S-006; shows `session.user.email` to prove the session)
- `tests/unit/auth/*.test.ts`, `tests/e2e/auth.spec.ts` (create)
- `.env.example` (create), `.gitignore` (change: `.env*`, `prisma/dev.db*` — keep `.env.example` tracked)

## Behaviour contract

### Sign up — `POST` via server action `createAccount`
Input: `{ email, password, confirmPassword, name? }`.
Validation (zod, same schema on client and server):
- `email`: trim, lowercase, valid email, ≤ 254 chars.
- `password`: 8–72 bytes (bcrypt truncates at 72), no composition rules; reject if it equals the email.
- `password === confirmPassword` (client-side check; server ignores `confirmPassword`).
Server steps:
1. Rate-limit check (below) → `rate_limited`.
2. Normalise email, `findUnique` on `User`.
3. If it exists → return `{ ok: false, error: "email_taken" }` (see enumeration note).
4. `hashPassword(password)` (bcrypt cost 12), `prisma.user.create`.
5. Return `{ ok: true }`; the form then calls `signIn("credentials", { email, password, callbackUrl: "/dashboard" })` so the user lands logged in (AC 1).
Return shape: `{ ok: true }` or `{ ok: false, error: "invalid_input" | "email_taken" | "rate_limited" | "server_error", fieldErrors?: Record<string,string> }`.

### Log in — NextAuth Credentials `authorize`
1. Validate shape with the sign-in zod schema; invalid → `null` (no session).
2. Rate-limit by `email + client IP` → on limit, throw so the page can show the generic error with a short wait notice (`rate_limited` surfaced via `?error=CredentialsSignin&code=rate_limited` or the form's own call result).
3. `findUnique` by normalised email. If missing, still run a bcrypt compare against a fixed dummy hash (constant-ish time), then return `null`.
4. `verifyPassword`; on failure return `null`.
5. Return `{ id, email, name }` → NextAuth issues a JWT session cookie (httpOnly, `sameSite=lax`, `secure` in production, 30-day maxAge).
6. `jwt` callback copies `user.id` to `token.sub`/`token.uid`; `session` callback exposes `session.user.id` and `session.user.email`.
Errors: single generic message "Email or password is incorrect." for every credential failure — no distinction between unknown email and wrong password (AC 3, no enumeration).

### Log out — `signOut({ callbackUrl: "/" })`
Clears the session cookie and returns to `/`. With JWT sessions this ends the browser session; a copied token stays valid until expiry (accepted, ADR-005). The user menu switches back to "Log in / Sign up".

### Route protection — `src/middleware.ts`
`matcher: ["/dashboard/:path*", "/progress/:path*"]`. Unauthenticated → redirect to `/auth/sign-in?callbackUrl=<original>`. After sign-in, honour `callbackUrl` (same-origin relative paths only — reject absolute/`//` URLs to avoid open redirect). Public: `/`, `/lessons`, `/lessons/*`, `/auth/*`.

### Rate limiting (deliberate simplification)
In-memory `Map` keyed `email|ip`; 5 failures per 15 minutes, then reject with `rate_limited` until the window passes; reset the entry on success. Single-instance only — on Vercel serverless each instance has its own map, so this is defence-in-depth, not a guarantee. Upgrade path: Postgres-backed or Upstash counter (new decision, needs cost sign-off) when real traffic arrives. Logged as a 🟡 line in the spec's risk note.

## Security requirements
- No password, hash, or session token in logs, error messages, analytics or URLs. `console.error` gets the error only, never the payload.
- Email stored lowercase; unique index is the duplicate-account guard (also catch Prisma `P2002` and map to `email_taken` to close the check-then-create race).
- `NEXTAUTH_SECRET` required in every environment; fail fast at startup if missing in production.
- Sign-up and sign-in forms are same-origin server actions/NextAuth routes (CSRF covered by NextAuth's token for sign-in and Next.js origin checks for server actions).
- Generic sign-in errors; sign-up may reveal "email already registered" (deliberate UX trade-off, noted in threat model for devsecops to confirm).
- Cookie flags as above; no `localStorage` token.

## Edge cases
- Duplicate email with different case or surrounding spaces → treated as the same account.
- Password > 72 bytes → rejected at validation with a clear message (never silently truncated).
- Whitespace-only name → stored as `null`.
- Already signed in and visiting `/auth/sign-in` → redirect to `/dashboard`.
- Session expires mid-use → middleware redirects to sign-in with `callbackUrl`; no crash.
- DB unavailable during sign-in → generic error, `server_error` logged without credentials.
- Logout with an already-expired session → no error, lands on `/`.

## Test plan for tester
Unit (Vitest):
- [ ] `hashPassword` → `verifyPassword` round-trip; wrong password fails; hash is not the plaintext.
- [ ] Password length boundaries (7, 8, 72, 73 bytes); email normalisation.
- [ ] Rate limiter: 5 failures → blocked, window expiry (fake clock) → allowed, success resets.
- [ ] `authorize` returns `null` for unknown email (and still runs a hash compare) and for wrong password.
- [ ] Server action: `email_taken` for existing email (mixed case), `P2002` mapped, `invalid_input` for bad payloads.

E2E (Playwright, SQLite test DB reset per run):
- [ ] AC1: new email → sign up → lands on `/dashboard`, header shows the email.
- [ ] AC2: log out, log in with same credentials → `/dashboard`.
- [ ] AC3: wrong password → error text shown, still on sign-in, no session; `/dashboard` redirects to sign-in.
- [ ] AC4: log out → header shows Log in/Sign up; `/dashboard` redirects to sign-in.
- [ ] Protected route: signed-out `/dashboard` → `/auth/sign-in?callbackUrl=%2Fdashboard`, then sign-in lands on `/dashboard`.
- [ ] Open-redirect attempt `?callbackUrl=https://evil.example` stays on this site.
- [ ] Keyboard-only sign-up and sign-in; labels/`aria-describedby` on errors; axe scan on both auth pages (no serious/critical).

Commands (need Node 20+): `npx prisma generate`, `npx prisma migrate dev`, `npm run lint`, `npm run build`, `npm run test`, `npm run test:e2e`.

## Out of scope
Password reset, email verification, magic link/SSO, roles/admin, account deletion, profile editing, progress persistence (S-006), remember-me toggle, 2FA. Any of these needs a new story.

## Risks / notes
- 🔴 Data + auth decision already made by the PO under unattended guardrails; revisit when the stakeholder answers budget/scale/regions/data sensitivity (`ai-team/decisions/hosting-data-auth.md`). The schema is kept provider-neutral and OAuth-ready so a switch to magic link/SSO is additive, not a rewrite.
- 🟡 In-memory rate limit is per instance (above).
- 🟡 JWT sessions cannot be revoked server-side before expiry (30 days). If "log out everywhere" or admin ban becomes a requirement, switch to DB sessions (ADR-005 consequence).
- Build/test blocked in this environment (no node/npm) until a toolchain exists.
