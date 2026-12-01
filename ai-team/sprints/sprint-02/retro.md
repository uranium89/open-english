# Sprint 2 Retrospective

Date: 2026-12-01 · Facilitator: Scrum Master
Sprint: 2 (2026-12-01 → 2026-12-07, closed on day 1)
Review with the verified numbers: `review.md`. This file does not restate them.

## 1. The one finding that matters

**Six points were delivered on day 1 of a five-day sprint, and nothing in the
process noticed.**

That is not a team running fast. It is a plan sized from a sample of sprints that
each finished inside a day — Sprint 1 delivered 2 stories in under a day, so
"3 points ≈ one working day" and "capacity = 2 stories" were both calibrated
against a floor, not a ceiling. The plan was not wrong; it was too small, and it
will keep being too small until capacity comes from measured throughput instead of
from a story count.

The honest limit of that conclusion: **N=1**. One sprint is not a trend. What we
know is that 6 points took one day, not that 30 points would take five. Any action
that assumes linear scaling would repeat the same mistake with bigger numbers.

## 2. Keep

- **The hard gate between stories.** S-004 could not start until S-003 merged, and it inherited a schema that already worked instead of inventing one.
- **Evidence that names what ran.** S-004's a11y evidence ran axe with `color-contrast` **enabled**, and its `test-result.md` says so. That is the direct fix for the S-003 failure and it worked within the same sprint.
- **The authorisation tests.** User A cannot read or write user B's progress, tested rather than asserted. Two sprints ago that would have been a sentence in a review.
- **Reseed safety found before it bit.** The `(lessonId, term)` identity plus a two-run reseed test means content updates will not silently delete learner progress later. Someone looked at a bug that had not happened yet.
- **Stopping the line at one scope change.** S-005 stayed uncommitted even when four idle days appeared. The temptation to fill time was refused, and that is why the increment is coherent.

## 3. Stop

- **Sizing capacity from a story count.** It produced a sprint with four empty days and still read as "on track".
- **Estimating a story after it is finished and calling it data.** S-003's 3 points describe it; they do not forecast anything. Only S-004's 3 points were a real forecast, and that is the only predictive point in the project.
- **Letting a conditional action sit unowned.** R7 was written as "if a `v0.1.1` is ever cut" and nobody was expected to watch for it. It did not fail; it was never checkable. Conditional actions need a trigger and a watcher, or they are decoration.
- **Declaring a sprint done with nothing released.** Sprint 2 delivered an increment but no release, and the tag is still `v0.1.0`.

## 4. Start

- **Capacity from throughput, with a pull rule** — commit to what one measured day produced, and pull the next item when work in progress hits zero, instead of pre-committing five days of a guess.
- **A Definition of Done in `PROCESS.md`.** It still is not there. See R2 below: a Sprint 1 action that was reported as assigned and never landed.
- **Sprint-length check as a real decision.** If Sprint 3 also empties in under two days, the ceremony overhead is a bigger cost than the sprint length saves.

## 5. Sprint 1 actions, checked against artifacts

Not against memory, and not against what anyone said they would do.

| ID | Action | Evidence found | Verdict |
|---|---|---|---|
| R1 | Retro written and published before the next plan | `sprints/sprint-01/retro.md` exists, committed in `8e383f2` before `sprint-02/plan.md` in the same pass | **Done, late** — it exists and precedes the plan, but it was written retroactively at planning, not at sprint close |
| R2 | Add a Definition of Done to `PROCESS.md`, including "CI green on `main`" | `rg "Definition of Done" ai-team/PROCESS.md` → no match. The DoD lives in sprint plans and story files, not in the process doc | **Not done** — assigned to the Tech Lead, never landed |
| R3 | A risk accepted in a review names the command that proves it, or is marked unverified | `review.md` §10 is an explicit unverified list (good), but §8's risk table names no commands | **Partly done** — the habit exists, the specific requirement does not |
| R4 | Groom S-003…S-006 with DoD, non-goals, open questions | All four story files rewritten in `8e383f2`, each with DoD, non-goals, schema ownership | **Done** |
| R5 | Decide the data model owner: S-003 schema, S-004 progress | Recorded in `plan.md`; executed as two migrations (`20261201040657`, `20261201134214`) | **Done, owner substituted** — the split worked, but the named owner (Enterprise Architect Lead) never signed it, and the `WordProgress` naming change went through without that check |
| R6 | Plan non-story capacity explicitly, max 1 infra item | `plan.md` § Duration has the slot; `board.md` tracks it | **Done as a rule** — and the slot then went unused while the release stayed blocked, so the cap protected capacity without protecting the outcome |
| R7 | Add a `v0.1.0` retro/CI correction note if `v0.1.1` is cut | `git tag` → only `v0.1.0` | **Not applicable** — but see Stop: it was uncheckable by design |

**Two of seven failed (R2, R3), one was late (R1), one was never checkable (R7).**
The pattern in R2 and R3 is the same: an action assigned to a role, with no
artifact, reported as handled. That is the same failure shape as a green gate
looking at nothing.

## 6. Velocity, recorded honestly

| Measure | Value | Meaning |
|---|---|---|
| Stories | 2 (S-003, S-004) | both committed, both delivered |
| Points | 6 of 6 committed | S-003 3 + S-004 3 |
| Elapsed working days | 1 | all committed work merged 2026-12-01 |
| Throughput | **6 points / 1 day**, N=1 | the project's first real number |
| Predictive points | 3 (S-004 only) | S-003 was estimated after it finished |

What this does **not** support: planning 30 points for a five-day sprint. One data
point says the current capacity is under-sized; it does not say by how much. Sprint
3 should commit the number we have measured and pull more, not extrapolate.

## 7. Action items

Every action lands in exactly one place. "Noted" is not an action.

| ID | Action | Destination | Owner | Due |
|---|---|---|---|---|
| A1 | Capacity rule: commit to measured throughput (6 points), pull the next item when WIP reaches 0, ceiling 12 points for Sprint 3. Stop sizing from story count | **Rule** — `SCRUM.md` § Rhythm, `sprint-03/plan.md` | Scrum Master | Sprint 3 planning, 2026-12-02 |
| A2 | Add the missing Definition of Done to `PROCESS.md` (closes failed R2), with "CI green on `main` after merge" and "evidence names what ran" | **Rule** — `PROCESS.md` | Scrum Master | 2026-12-02 |
| A3 | Risk tables in reviews must name the command that proves the risk, or be marked unverified (closes R3) | **Rule** — review checklist in `PROCESS.md` | Scrum Master | 2026-12-02 |
| A4 | Land the release workflow so `feat(S-004)` produces v0.2.0 — the only thing between this sprint and a release | **Issue** — GitHub, owner named on it | Tech Lead | before Sprint 3 review |
| A5 | First content batch: 30 lessons / 300 words, brief and checklist in `CONTENT.md` | **Issue** — #14 (already open, 5 points) | Product Owner | Sprint 3 |
| A6 | If Sprint 3 also empties in under two working days, shorten the sprint to 2 days rather than adding stories | **Rule** — trigger recorded in `sprint-03/plan.md` | Scrum Master | Sprint 3 review |
| A7 | Record the velocity baseline as a standing fact, so future planning does not restart from "no data" | **Memory** — channel | Scrum Master | now |

### Why A1 is a rule and not "recalibrate the scale"

Changing "3 points = one day" to "3 points = half a day" would fix nothing: the
same guess, relabelled, and next sprint plans 12 points with no better basis. The
fix is to stop forecasting from a scale and start committing from throughput, then
let the next two sprints establish whether throughput is stable.

## 8. What would make this retro wrong

- If Sprint 3's content work takes the full week, throughput is **not** 6/day and the problem was story selection, not capacity. A1's pull rule then behaves correctly by not over-committing, and A6 should not fire.
- If the release workflow keeps slipping, A4's issue will age without an owner acting, and the next retro should treat release as a capability gap, not a task.

## 9. Not verified here

- The UI evidence (screenshots, axe, keyboard, sticky indicator) is the Tech Lead's, in the story folder. This retro used commits, CI runs, tags, issues and the docs — not a rendered page.
- Per-story hours do not exist in the repo, so the "6 points in one day" is derived from merge dates, not from time tracking. It is right at the day level and says nothing about how the day was spent.
- Real screen readers, 200% zoom, a physical 320px device, concurrent double-marking: unverified by anyone.
