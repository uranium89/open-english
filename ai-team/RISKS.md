# Risk Register

## Gaps
- **GitHub CLI not installed** (kickoff step 2): `gh` is unavailable in this environment. Story issues, project board, milestones and PRs fall back to local commits until `gh` is installed. Orchestrator to re-check before each sprint.
- **Business interview unattended**: only the original request is known; all other guardrails are `UNKNOWN`. Every decision depending on them is 🔴 until the stakeholder answers.

## Decisions pending
- Stack, data storage, auth, hosting, budget, scale, deadline, UI direction — all 🔴 (see `ai-team/decisions/`).
