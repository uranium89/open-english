# Architecture

## GitHub
- Repository: https://github.com/uranium89/open-english.git
- GitHub CLI (`gh`): not installed. Fall back to local commits until available.
- Default branch: `main`.

## Guardrails (unattended: only original request known)
- Original request: "I want to build an english learning app for everyone."
- All other guardrails UNKNOWN → any decision depending on them is 🔴.

## Team
- Mode: **fullstack + ui-designer** (product has a UI; ui-designer enabled).
- Roles: product-owner, architect, coder (fullstack), ui-designer, tester, devsecops, reviewer.

## Stack (recommended defaults)
- Framework: Next.js 16 (App Router) + React 19 + TypeScript (upgraded per DEC-001).
- Styling: Tailwind CSS.
- UI components: shadcn/ui (Radix primitives) — well-known, accessible, themeable.
- ORM: Prisma.
- Database: SQLite for local dev; Postgres for production (🔴 hosting/data decision).
- Auth: NextAuth.js, email + password with bcrypt hashing (🔴; stakeholder may switch to magic link/SSO).
- Testing: Vitest (unit), Playwright (e2e).
- Lint: ESLint + TypeScript strict.

Risk: 🔴 for data/auth/hosting/scale/budget dependencies; 🟢 for framework/tooling defaults.

## Folder Structure
```
src/
  app/            # routes, layouts, pages
  components/     # shared UI (shadcn/ui + custom)
  lib/            # utils, db client, auth config
  server/         # server actions / API handlers
  styles/         # global css, tokens
prisma/
  schema.prisma
tests/
  unit/
  e2e/
ai-team/          # process artifacts
```

## Quality Gates
- Build: `npm run build`
- Lint: `npm run lint` (eslint + `tsc --noEmit`)
- Test: `npm run test` (vitest) + `npm run test:e2e` (playwright)
- Accessibility: axe scan on base layout (S-001).
- Security (dependencies): `npm audit --audit-level=high` (osv-scanner `osv-scanner --lockfile package-lock.json` once lockfile exists).
- Security (secrets): `gitleaks detect --source . --no-git` (run in CI and pre-commit).
- Security (SAST): `semgrep scan --config p/typescript --config p/nextjs .` (run in CI).
- Security (containers, when Dockerfile added): `trivy image <image>` + `trivy fs .`.
- CI: none yet in repo; add `.github/workflows/quality.yml` running build/lint/test/audit/gitleaks/semgrep when scaffolding lands. gh unavailable → local commits.
## Decisions
- ADRs in `ai-team/adr/`.
- ADR-005: NextAuth v4 Credentials + JWT sessions (30 days), bcryptjs cost 12, provider-neutral Prisma schema. 🔴, see `ai-team/stories/S-002-auth/spec.md`.
- 🔴 decision briefs in `ai-team/decisions/` (need stakeholder input).