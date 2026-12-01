# Sprint 3 Board

Sprint: 2026-12-02 → 2026-12-08 (5 working days)
Goal: a released app with real lesson content and a practice exercise.
Plan: `plan.md`. Sprint DoD: `PROCESS.md` § Sprint Done includes the release.

## In play

| Item | State | Owner | Note |
|---|---|---|---|
| #16 release pipeline | **In Review — green, awaiting merge** | Backend Lead | MERGEABLE, 5 checks pass, deploy skipped by design |
| S-007 (#14) content | **In Progress — conditional review** | Product Owner | 2 blockers (M1, M2); 120 words drafted, not promoted |
| S-005 (#6) practice | **Done** | Tech Lead | PR #17 merged, main green, released in v0.3.0 |
| S-006 progress | Out | — | Sprint 4; streak needs named tests first |

## The only thing that converts work into a release

`#16` merges → the release job reads `feat(S-004)` since `v0.1.0` → cuts **v0.2.0**.
Verified as green and mergeable on 2026-12-01. Nothing else is required.

Rule in force: only the orchestrator merges, after acceptance. The merge creates a
real tag, which is the one action here that is awkward to undo — so it is not taken
by a working agent on its own initiative.

## Blockers

| Blocker | Who clears it | Effect if left |
|---|---|---|
| #16 not merged | orchestrator (one word) | no release, third sprint running without one |
| Content M1/M2 unfixed | Product Owner | 64 sample words remain; Sprint 4 has nothing to build on |
| Content re-check after fixes | QC Lead | unreviewed content cannot ship by rule |
| Vercel secrets | stakeholder | deploy stays skipped; release unaffected |

## Flow rules

- A story is Done only when its PR is green, merged, and `main` is re-checked green.
- Evidence must name what ran. A skipped job is not a passing job.
- Sprint Done requires the release tag to exist, or a one-line reason in the review.
- Pull, do not add: when WIP hits 0, pull S-005's remainder; never invent a third story.

## Log

- 2026-12-02 — Sprint 3 opened. Planned under the throughput rule for the first time:
  6-point floor, 12-point ceiling, 8 in play. Release ordered first because it is the
  only item that turns two sprints of work into something shipped.

## PR review — 2026-12-01 (Scrum Master)

Three PRs open, all MERGEABLE with every required check green. Reviewed against the
DoD, not against their descriptions.

| PR | What it really changes | DoD | Verdict |
|---|---|---|---|
| [#21](https://github.com/uranium89/open-english/pull/21) `chore(deploy)` | Vercel + Neon Postgres, derived PG schema, CI job that fails when the schema moves without a migration | AC in #20; **no `sp` estimate on #20**; `Closes #20` | **Accept** — merge first. `chore` → no version bump, and it makes `main` the deployed truth |
| [#19](https://github.com/uranium89/open-english/pull/19) `fix(S-005)` | `recordAttempt` counted answers, not words: one word ×12 scored "12 / 5" | Green, 120/120; **no linked issue** | **Accept** — cuts **v0.3.1** |
| [#22](https://github.com/uranium89/open-english/pull/22) `fix(S-005)` | `/practice` 404 from nav + hero; "Practise again" kept client state | Green, 125/125; **no linked issue** | **Accept** — cuts **v0.3.2** if merged after #19 |

Merge order: **#21 → #19 → #22**. #21 is infrastructure and touches the deploy path,
so it should be the state `main` is in before any behaviour fix lands on production.
#19 before #22 because a wrong score is a data-integrity defect and a dead link is a
navigation defect; if only one merges today, it should be #19.

**Two process gaps in this set, recorded rather than fixed quietly:**
1. #19 and #22 have **no linked issue**, so both post-Done defects are invisible to
   the sprint count and to `Closes #n`. Sprint 3 therefore has **2 defects found after
   Done** that no metric currently reflects.
2. Two `fix:` PRs from the same story produce **two patch releases** (v0.3.1, v0.3.2)
   for one sprint. Correct per semantic-release, and worth knowing before it looks
   like churn.

**Not reviewed here:** the code itself. Every verdict rests on green checks, the diff
file list, and the stated AC — the same standard that let the 3.8:1 chip through in
S-003. The distinguishing evidence this time is that both fixes name the failing case
and reproduce it in a test.

## Milestone state — 2026-12-01

| Milestone | Due | Open | Points open | Note |
|---|---|---|---|---|
| Sprint 3 | 2026-12-08 | 2 | 6 of 12 ceiling | description was stale (said practice comes after content) — rewritten; due date added |
| Sprint 4 | 2026-12-15 | 6 | 8 | opened with the Product Owner's proposed scope; S-008/S-009 deliberately out |

**Capacity check:** Sprint 3 has 6 points open against a 12-point ceiling, and only
#23 (1 point) is actionable while content waits on the review loop. The A6 trigger
from the Sprint 2 retro is therefore live: if the content batch does not clear review
in two working days, the next sprint is cut to 2 days rather than padded.

## 2026-12-01 — mid-sprint scope change (Scrum Master, as lead)

**Decision:** pulled #26 (S-010, 2), #27 (S-011, 1) and #28 (S-012, 1) from Sprint 4
into Sprint 3.

**Why, in one line:** QC passed the 120-word batch but blocked promotion on those
three, so the sprint's own Must (S-007) could not finish without them. A sprint
whose Must is gated by backlog items planned for later is a planning inversion, not
a capacity problem.

| Before | After |
|---|---|
| 6 points open, 1 actionable | **10 points open** against the 12-point ceiling |
| Must blocked by future conditions | Must unblocked once #26–#28 merge |

Staying legal: 10 ≤ 12, so this is a pull inside the ceiling, not a capacity breach.
The A6 trigger still stands — if this sprint empties in under two days, the next one
is two days long rather than padded.

Sprint 4 now holds 3 stories (#29, #30, #31 — 4 points) and will need re-planning
when its turn comes; it no longer carries the prerequisites it assumed.

## 2026-12-01 — state at the pull

| Item | State |
|---|---|
| `main` | `4ca7cf6`, branch protection on 4 required checks |
| Releases | v0.1.0 → **v0.3.2**, five tags, semantic-release only |
| Open PRs | none |
| S-005 practice | Done, released, entry points fixed in #22 |
| S-007 content | **QC PASS** — 120 words, A1 6/6, A2 6/6; promotion blocked by #26–#28 |
| #23 sign-up P0 | assigned to Backend Lead, no PR yet |
| #26/#27/#28 | pulled in; dispatched this turn |
