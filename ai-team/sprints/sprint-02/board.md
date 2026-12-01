# Sprint 2 Board

Sprint: 2026-12-01 → 2026-12-07 (5 working days)
Goal: find lessons by level, study one to completion, progress stored.
Sprint DoD: `plan.md` § Sprint Definition of Done.

## Committed stories

| Story | State | Owner | Started | Merged | Note |
|---|---|---|---|---|---|
| S-003 catalog | **Done** | Tech Lead | 2026-12-01 | 2026-12-01 | PR #9; CI green on main |
| S-004 vocabulary lesson | **Done** | Tech Lead | 2026-12-01 | 2026-12-01 | PR #12; CI green on main |
| S-005 practice | Not committed | — | — | — | Pull only if both merge green by 2026-12-03 |
| S-006 progress | Out | — | — | — | Sprint 3 |

## Velocity (closed 2026-12-01)

| Measure | Value |
|---|---|
| Stories | 2 of 2 (S-003, S-004) |
| Points | **6 of 6** committed |
| Elapsed working days | **1** of 5 |
| Throughput | **6 points / day** — N=1 |
| Predictive points | 3 (S-004 only); S-003 was sized after it finished |
| Defects after Done | 1 (chip contrast 3.8:1, fixed in #11) |
| Non-story slot | unused (0 of 1) |
| Released | **No** — only `v0.1.0` exists; v0.2.0 blocked on issue #15 |

The sprint finished on day 1 and nothing noticed until review. The capacity rule
now comes from throughput, not from a story count — see `SCRUM.md` § Capacity and
sprint length.

## Non-story slot (max 1)

Empty. To use it, add the item here with a reason. Candidates: Node 20 action
bumps. Do not absorb infra work silently the way Sprint 1 did.

## Flow rules for this sprint
- A story moves to In Progress only when someone is actually working it.
- A story moves to Review only when its PR is open with CI running.
- A story moves to Done only when its PR is green, merged, and `main` is
  re-checked green. Local evidence alone does not move a story.
- Blocker or scope change: record it here in one line, then tell the stakeholder.

## Log
- 2026-12-01 — Sprint 2 started. Plan reconciled from the Scrum Master's and Product
  Owner's versions; planning questions closed; S-003 handed to the Tech Lead.
- 2026-12-01 — S-003 Done. PR #9 merged (`e790df3`), contrast follow-up #11, `main` at
  `b647af9`, CI re-checked green on `main`, #3 closed. Sprint is 1 of 2 committed
  stories done on day 1.
- 2026-12-01 — S-004 gate is cleared: it can start. It is **not** dispatched from
  here; the Product Owner owns sequencing and S-003 already took two overlapping
  instructions, so I am not sending a third.
- 2026-12-01 — Two process gaps found at start, recorded in `plan.md` § Release and
  § Sizing: no release mechanism is configured at all, and no story has an estimate.

## Sprint health (day 1)

| Signal | Value |
|---|---|
| Committed stories done | 1 of 2 (S-003) |
| Committed stories started | 1 of 2 |
| Blockers | 0 |
| Scope changes | 0 |
| Defects found after Done | 1 (selected-chip contrast, fixed in #11 — found after S-003 merged, not after the sprint) |
| Uncounted infra work used | 0 of 1 slot |

The contrast bug is the one honest warning here: PR #9 was green with the axe
`color-contrast` rule disabled, so the gate proved less than it looked. That is the
Sprint 1 lesson repeating at a smaller scale — the check was green, the thing was
not. Rule going forward: accessibility evidence must name which rules ran, and
"green" with a rule disabled is not a pass.
- 2026-12-01 — Scrum loop documented in `ai-team/SCRUM.md` (each stage, owner,
  evidence, cadence). No daily scrum is scheduled — the team reports on demand.
  Sprint 2 Review + Retro has **no scheduled job** either (removed on request);
  it is run on request before Sprint 3 planning. Sprint 2 still ends 2026-12-07.
- 2026-12-01 — Loop model revised to the signal-driven 8-stage version in
  `SCRUM.md` (Signals → Discovery → Backlog → Refinement → Planning → Sprint →
  Increment → Review → Retro). Added the Execute→Verify→Checkpoint inner loop and
  four checkpoint gates; Increment now counts only through the DoD. Stage 8 output
  must land as a rule, a memory, or an issue — three channel memories saved so far.
- 2026-12-01 — Sprint 2 closed. Both stories merged (PR #9, #12), 6 of 6 points, one
  defect found after Done and fixed. **No release**: v0.2.0 is blocked on issue #15
  (release workflow), not on a decision. Milestone closed at 2/2 issues.
- 2026-12-01 — Retro written (`retro.md`). Sprint 1 actions checked against artifacts:
  R2 and R3 failed, R1 was late, R7 was never checkable. Actions A1–A7 each routed to
  a rule, a memory, or an issue.
