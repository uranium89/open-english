# Threat model: S-002 Auth — email/password sign up, log in, log out

Status: Ready for implementation (coding gated — see spec.md "Gate and prerequisites")
Owner: DevSecOps Lead
Scope: NextAuth v4 Credentials provider, JWT sessions (30-day maxAge), bcryptjs cost 12, Prisma (SQLite dev → Postgres prod), in-memory rate limiting. No code changes in this document.

## Assets
- User credentials: email (PII) + password hash.
- Session JWT cookie (httpOnly, sameSite=lax, secure in prod).
- `NEXTAUTH_SECRET` (symmetric key signing the JWT).
- Database rows: `User`, `Account`, `Session`, `VerificationToken`.

## Trust boundaries
- Browser ↔ Next.js server (HTTPS in prod, localhost in dev).
- Next.js server ↔ Prisma DB (same host in dev; managed Postgres in prod).
- Public internet → auth endpoints (untrusted input).

## Threats and mitigations

### 1. Credential stuffing / brute force
- **Threat:** automated login attempts against known emails.
- **Mitigations:** in-memory limiter 5 failures / 15 min per `email|ip`; reset on success; generic error "Email or password is incorrect." so no signal leaks.
- **Residual risk:** per-instance limit on serverless (Vercel) — each instance has its own map; defence-in-depth only. Upgrade path: Postgres/Upstash counter (needs cost sign-off).
- **Acceptance:** after 5 failed attempts for an email+IP, the 6th returns `rate_limited`; succeeds after window expiry; success resets counter.

### 2. User enumeration
- **Threat:** sign-in error differs for unknown vs wrong-password; sign-up reveals registered emails.
- **Mitigations:** sign-in always returns the same generic error; unknown email still runs a bcrypt compare against a fixed dummy hash (constant-ish time). Sign-up returning `email_taken` is a deliberate UX trade-off (spec §Security requirements) — acknowledged; rate-limit sign-up too.
- **Acceptance:** sign-in response time and body are identical for unknown email vs wrong password; sign-up reveals `email_taken` only (documented trade-off); sign-up is rate-limited.

### 3. Session fixation / hijacking
- **Threat:** attacker fixes a session token; XSS steals token; CSRF.
- **Mitigations:** JWT issued only after successful `authorize`; cookie httpOnly (no JS access), sameSite=lax, secure in prod; no token in localStorage; NextAuth CSRF token protects sign-in; server actions are same-origin checked.
- **Acceptance:** session cookie has httpOnly + sameSite=lax + secure (prod); no session token in localStorage or URL; CSRF token validated on sign-in.

### 4. Password storage and handling
- **Threat:** plaintext or weak hash leaks via logs, errors, analytics, URLs, DB dump.
- **Mitigations:** bcryptjs cost 12; `hashPassword`/`verifyPassword` only in `src/server/auth/password.ts`; never log/store plaintext; `console.error` gets error only, never payload; password 8–72 bytes validated (no silent truncation); reject if password equals email.
- **Acceptance:** stored `passwordHash` ≠ plaintext and verifies; no password/hash/token appears in logs, errors, analytics, URLs; >72-byte password rejected with clear message.

### 5. JWT replay / revocation gap
- **Threat:** copied JWT stays valid after logout or account compromise; no server-side revocation.
- **Mitigations:** 30-day maxAge; JWT holds only id/email/name; logout clears cookie client-side. Accepted risk per ADR-005 (MVP).
- **Acceptance:** logout clears the session cookie and returns to `/`; documented that a copied token stays valid until expiry (accepted, no instant ban in MVP).

### 6. Open redirect via callbackUrl
- **Threat:** `?callbackUrl=https://evil.example` redirects off-site after login.
- **Mitigations:** middleware honours only same-origin relative paths; reject absolute and `//` URLs.
- **Acceptance:** open-redirect attempt stays on this site (E2E test).

### 7. DoS via bcrypt cost
- **Threat:** attacker floods sign-up/login to exhaust CPU (bcryptjs is CPU-bound JS).
- **Mitigations:** rate limit on both endpoints; cost 12 ~100–250 ms per hash; per-route concurrency care later.
- **Acceptance:** rate limit applies to sign-up and sign-in; bcrypt cost is 12 (not higher) to bound CPU.

### 8. Secret management
- **Threat:** `NEXTAUTH_SECRET` missing/weak leaks JWT signing key; `.env` committed.
- **Mitigations:** `NEXTAUTH_SECRET` required in every env; fail fast at startup if missing in production; `.env` gitignored; `.env.example` tracked with placeholder; `gitleaks` in quality gates.
- **Acceptance:** app fails fast in production if `NEXTAUTH_SECRET` missing; `.env`/`prisma/dev.db` are gitignored; `.env.example` committed; gitleaks scan clean.

### 9. SQL injection / data integrity
- **Threat:** injection via Prisma; race on duplicate email.
- **Mitigations:** Prisma parameterised queries only; unique index on email (case-normalised, trimmed); catch Prisma `P2002` and map to `email_taken` to close check-then-create race.
- **Acceptance:** no raw SQL with user input; duplicate email (mixed case/spaces) maps to `email_taken`; P2002 handled.

### 10. Personal data retention and privacy
- **Threat:** excessive PII stored/logged; no deletion path.
- **Mitigations:** store only email + optional name + createdAt; email lowercased; no password in any log; out-of-scope items (account deletion, profile editing) tracked as future stories.
- **Acceptance:** only email/name/createdAt stored; no PII in logs; account deletion remains a future story (documented).

### 11. SQLite → Postgres migration safety
- **Threat:** schema change breaks prod migration; enums/SQLite-specific features.
- **Mitigations:** no Prisma enums; provider-neutral schema; migration documented (`migrate deploy`); env-based provider switch.
- **Acceptance:** schema uses no enums/SQLite-only features; prod switch is provider change + `migrate deploy` only.

## Security acceptance criteria (for S-002 DoD)
1. Sign-in returns one generic error for unknown email and wrong password; response time comparable (dummy bcrypt compare).
2. Rate limit: 5 failures → blocked with `rate_limited`; resets on success and after window.
3. Session cookie: httpOnly, sameSite=lax, secure in prod, 30-day maxAge; no token in localStorage/URL.
4. No password, hash, or session token in logs, errors, analytics, URLs.
5. Passwords bcrypt cost 12; 8–72 bytes enforced; password ≠ email enforced.
6. `NEXTAUTH_SECRET` required; fail fast in prod if missing; secrets not committed (gitleaks clean).
7. callbackUrl open-redirect blocked (same-origin relative only).
8. Duplicate email (case/space variants) → `email_taken`; P2002 mapped.
9. Sign-up and sign-in rate-limited.
10. axe scan on auth pages: no serious/critical a11y violations (per ui-spec).
11. Out-of-scope items (reset, verification, 2FA, deletion) are NOT implemented in S-002.

## Residual risks (accepted / tracked)
- 🟡 In-memory rate limit is per instance (serverless).
- 🟡 JWT cannot be revoked before expiry (30 days); no "log out everywhere"/instant ban in MVP.
- 🔴 Auth + personal data decision was made under unattended guardrails (UNKNOWN budget/scale/regions/data sensitivity); revisit per `ai-team/decisions/hosting-data-auth.md`.
- Scanner tooling (osv-scanner, semgrep, trivy) not installed in this env; run in CI when available.