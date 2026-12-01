# Sprint 1 Review — v0.1.0

## 1. Sprint goal met?
Yes. Design foundation and email/password auth are both Done and merged to `main`.

## 2. What you can try now
- Open the app home page: responsive layout, desktop + mobile navigation.
- Sign up at `/auth/sign-up` → auto sign-in → `/dashboard` shows your email.
- Log in at `/auth/sign-in`, log out; wrong password shows a generic error and no session.
- Screenshots: `ai-team/stories/S-001-design-foundation/screenshots/` and `ai-team/stories/S-002-auth/screenshots/`.

## 3. Not finished
- None planned for Sprint 1. Lessons, practice and progress are Sprint 2+ (S-003…S-006).

## 4. Decisions waiting for you
- Business guardrails remain UNKNOWN (audience, scale, budget, data/regions, deadline, maintenance). Defaults were used; revisit when you can answer.

## 5. Top risks
- 🟡 4 high advisories in the dev-only Prisma CLI tree (not shipped). Accepted; upgrade when patched.
- 🟡 gitleaks/semgrep not installed in this environment; manual secret scan clean. Close in CI.
- 🔴 No production deployment/observability yet; auth + personal data means an expert security review is recommended before public release.

## 6. Metrics
- Stories Done: 2 (S-001, S-002); Blocked: 0.
- Review loops: 0.
- Security findings blocked at gate: 0 (Next 14 criticals fixed by upgrade pre-merge).
- Defects reported after Done: none yet.

## Release
- Version **v0.1.0**, tagged on `main`. PR: #7 (S-002). S-001 direct-to-main exception documented.
