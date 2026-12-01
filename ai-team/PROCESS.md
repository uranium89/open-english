# Delivery Process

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
