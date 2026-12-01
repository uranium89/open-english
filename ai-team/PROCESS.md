# Delivery Process

How the whole Scrum loop runs, staged by stage with owners and evidence, is in
`ai-team/SCRUM.md`. This file holds the delivery rules inside a sprint.

## One PR per user story (enforced from S-002 onward)
- Every story is delivered on its own branch `story/<ID>-<slug>` and merged to `main` through a Pull Request.
- The PR title is `<ID>: <title>`; the PR body includes `Closes #<issue>` so the story's GitHub Issue is linked and auto-closed on merge.
- A story PR is merged only after Acceptance (test PASS, visual check PASS, security PASS, review APPROVED).
- Direct pushes of story code to `main` are not allowed. Only the orchestrator merges PRs, after Acceptance.
- Story docs (`ai-team/stories/<ID>/…`), code, and tests for that story all live on the story branch and PR.

## Pre-rule exception: S-001
- S-001 (Design foundation) was completed and pushed directly to `main` before this rule existed (commits `9b6d682`, `d18e16c`, `37dad91`). It has no PR.
- Retroactive PR is not meaningful (the work is already on `main` and a branch would produce an empty/behind-main diff). Documented here as an explicit direct-to-main exception.
- S-001's GitHub Issue #2 is closed as completed and its evidence lives in `ai-team/stories/S-001-design-foundation/`.

## Going forward
- S-002 and every later story: branch + PR, issue linked, merged after Acceptance.

## Release and versioning (semantic versioning, one release per sprint)
Each sprint produces exactly one release. Releases follow Semantic Versioning, tagged `vMAJOR.MINOR.PATCH`.

### Version rules
- We are pre-1.0. Sprint 1 = **v0.1.0**.
- A sprint that adds user-visible features (one or more feature stories) bumps **MINOR** (`v0.X.0`).
- A sprint with only fixes/chores (no new features) bumps **PATCH** (`v0.x.Y`).
- `MAJOR` stays `0` until the product is production-ready; the first production-ready release is **v1.0.0** (then MAJOR bumps on breaking changes, MINOR on features, PATCH on fixes).
- The version is decided at sprint review from the stories actually Accepted in that sprint.

### When a release is cut
- A release is created at the **sprint review / acceptance** step: after every sprint story is Accepted (or explicitly deferred) and the sprint review is written.
- The release is tagged on `main` **after** the sprint's story PRs are merged.
- DevSecOps Lead signs off the release security gate and owns the release pipeline/tagging; the orchestrator creates the tag and GitHub Release.

### Pre-release gate (all required)
- `npm audit` reports 0 vulnerabilities (or only stakeholder-accepted findings).
- gitleaks / semgrep (or documented fallback) clean.
- Every sprint story Accepted with evidence (test, visual check, security, review).

### Tag and release notes
- Tag format: `vX.Y.Z` (for example `v0.1.0`), created on `main`.
- Create the tag and GitHub Release with release notes generated from the sprint's **completed stories and their GitHub Issues**.
- Release notes list: stories shipped (IDs + issue links), security fixes, and known residual risks.
- Record the version in the repo (e.g. `package.json` `version` and the sprint `review.md`).

## Release history
- Sprint 1 → **v0.1.0** (target; cut at Sprint 1 review/acceptance).
