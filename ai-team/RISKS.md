# Risk Register

## Gaps
- **GitHub CLI not installed** (kickoff step 2): `gh` is unavailable in this environment. Story issues, project board, milestones and PRs fall back to local commits until `gh` is installed. Orchestrator to re-check before each sprint.
- **Business interview unattended**: only the original request is known; all other guardrails are `UNKNOWN`. Every decision depending on them is 🔴 until the stakeholder answers.
- **Security scanners not installed in this environment**: gitleaks, semgrep, osv-scanner, trivy are not available (no root/npm/node). Commands recorded in ARCHITECTURE.md Quality Gates; install in CI runner or dev container before first scan. `npm audit` requires Node + lockfile (none yet).
- **No CI yet**: repository has no `.github/workflows`; quality gates run locally until scaffolding/CI is added.
- **Container scanning (trivy) deferred**: no Dockerfile yet; add when containerization lands.
- **Screenshot/a11y tools not installed in this environment**: Playwright, axe-core, lighthouse unavailable (no node/npm). Commands recorded in ai-team/DESIGN.md; install in dev container/CI before first visual check.
## Decisions pending
- Stack, data storage, auth, hosting, budget, scale, deadline, UI direction — all 🔴 (see `ai-team/decisions/`).
