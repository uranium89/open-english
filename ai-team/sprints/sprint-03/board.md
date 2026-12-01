# Sprint 3 Board

Sprint: 2026-12-02 → 2026-12-08 (5 working days)
Goal: a released app with real lesson content and a practice exercise.
Plan: `plan.md`. Sprint DoD: `PROCESS.md` § Sprint Done includes the release.

## In play

| Item | State | Owner | Note |
|---|---|---|---|
| #16 release pipeline | **In Review — green, awaiting merge** | Backend Lead | MERGEABLE, 5 checks pass, deploy skipped by design |
| S-007 (#14) content | **In Progress — conditional review** | Product Owner | 2 blockers (M1, M2); 120 words drafted, not promoted |
| S-005 (#6) practice | **In Progress** | Tech Lead | schema + migration + `src/lib/practice/` already on disk |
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
