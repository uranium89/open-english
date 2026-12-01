# Risk Register

## Gaps
- **GitHub CLI installed**: `gh` 2.45.0 is now available (`/usr/bin/gh`). Earlier gap resolved; issues #1–#6 created via API. Re-check auth (`gh auth status`) before relying on PR workflows.- **Business interview unattended**: only the original request is known; all other guardrails are `UNKNOWN`. Every decision depending on them is 🔴 until the stakeholder answers.
- **Security scanners partly installed**: Node 20.18.1 / npm 10.8.2 are now available (`~/.local/bin`), so `npm audit` runs; gitleaks, semgrep, osv-scanner, trivy are still not installed. Commands recorded in ARCHITECTURE.md Quality Gates; install in CI runner or dev container before first scan.
- **No CI yet**: repository has no `.github/workflows`; quality gates run locally until scaffolding/CI is added.
- **Container scanning (trivy) deferred**: no Dockerfile yet; add when containerization lands.
- **Screenshot/a11y tools not installed**: Playwright browsers, lighthouse unavailable (no Chrome/Chromium on host). `npm run test` does run axe-core against the base layout in jsdom. E2E/screenshot/lighthouse checks recorded in ai-team/DESIGN.md remain unrun.
- **⛔ Next.js 14 dependency advisories (2026-12-01, S-001)**: `npm audit` reports 12 vulnerabilities (5 high, 3 critical). The runtime ones are in `next@14.2.35` (incl. critical RCE in the Image Optimization API for AVIF/SVG, DoS in Server Components/Actions) and `postcss` bundled with Next; the rest are dev-only (`vitest`/`tinypool`/`vite`/`esbuild`/`eslint-config-next`). No fixed 14.x exists — `npm audit fix --force` proposes `next@16.4.6`, a breaking upgrade. Architecture pins Next 14, so this needs an ADR decision before production. Interim: no `next/image` remote images are used yet; `images.unoptimized` can be set if images are added before the upgrade. See `ai-team/stories/S-001-design-foundation/impl-notes.md`.
## Decisions pending
- Stack, data storage, auth, hosting, budget, scale, deadline, UI direction — all 🔴 (see `ai-team/decisions/`).
