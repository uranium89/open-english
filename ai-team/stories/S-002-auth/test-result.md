# S-002 Test result

Status: PASS

## Commands (Node 22, Next 16.4.6)
- `npm run lint` (eslint + tsc) → exit 0
- `npm run test` (vitest) → 8 files, 45 tests passed (hashing, validation, rate limit, open-redirect guard, authorize, createAccount, sign-in/sign-up forms, axe)
- `npm run build` → exit 0 (auth pages + `/api/auth`)
- Live HTTP smoke: login 302 + valid 30-day session; `/dashboard` 200 with email; logout clears session; wrong password and missing CSRF create no session; external `callbackUrl` ignored. Cookie HttpOnly, SameSite=Lax.
- Playwright screenshots: `/auth/sign-in` and `/auth/sign-up` at mobile 390×844 and desktop 1280×800 → render correctly.

## Acceptance criteria
- [x] Sign up with new email creates account and logs in.
- [x] Valid credentials log in to dashboard.
- [x] Invalid credentials show an error, no session.
- [x] Log out ends session.
- [x] Security ACs from `threat-model.md` covered by tests/smoke.

Evidence: `ai-team/stories/S-002-auth/screenshots/sign-{in,up}-{mobile,desktop}.png`
