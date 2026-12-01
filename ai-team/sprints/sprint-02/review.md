# Sprint 2 Review — Learn loop

Written 2026-12-01 by the Product Owner. Sprint window 2026-12-01 → 2026-12-07,
but all committed work finished on **day 1**, which is the main thing to discuss.

## 1. Sprint goal met?

**Yes.** The goal was: a learner can find lessons by CEFR level and study one to
completion, with progress actually stored. Both halves exist and are merged.

- `main` at `8836360`, Quality and Deploy workflows green on `313882b` and `8836360`.
- #3 (catalog) and #4 (lesson) both closed by their merges.
- 6 of 6 committed points delivered: S-003 (3) + S-004 (3).

## 2. What the stakeholder can try

1. Open `/lessons` without signing in. Lessons appear grouped by level.
2. Filter to a level with `?level=A1`; the URL is shareable.
3. Filter to C1 or C2 — genuinely empty, so the empty state is real, not staged.
4. Open a lesson, get sent to sign in, and come back to that same lesson.
5. Mark words learned; the sticky indicator counts up; reload keeps it.
6. Unmark a word: the count drops, completion stays. That is a decision, see §5.
7. Finish all words: completion banner. Marking is idempotent.

## 3. Not finished

- **S-005 practice** — not committed. Pulling it requires your agreement under the
  plan's own rule, and it carries a new `PracticeAttempt` model.
- **S-006 progress and streak** — Sprint 3 by design; it reads what S-004 records.
- **The release itself.** No tag was cut. `v0.1.0` is still the only tag and there is
  no release workflow on `main` yet, so **v0.2.0 does not exist** and this sprint has
  no shipped release. The commit `feat(S-004)` is ready to produce it the moment the
  workflow lands.

## 4. Numbers

| Signal | Value |
|---|---|
| Committed / delivered | 2 / 2 stories, 6 / 6 points |
| Story PRs merged | #9, #12 (plus bookkeeping #10, #13 and a defect fix #11) |
| Defects found after Done | **1** — selected chip at 3.8:1 contrast, merged in #9, fixed in #11 |
| Blockers | 0 |
| Retros / review loops | 0 |
| Velocity | **6 points in 1 working day** — the first real data point, and N=1 |
| Non-story work | estimates + release analysis (DEC-002/003), no infra PR yet |

The velocity figure needs one caveat: S-003's estimate was set **after** the story was
finished, so it is a description rather than a forecast. S-004's 3 points were
predicted and met, which is the only genuinely predictive number here.

## 5. Decisions this sprint made, worth a second look

- **Sticky completion.** A finished lesson can show "7 of 8 learned" under a
  "Lesson complete." banner after an unmark. That is the decision working as
  specified — completion is a record, not a live count — but the two statements read
  as a contradiction on screen. If it bothers you at demo, the cheap fix is wording
  in the banner, not a change to the rule.
- **Catalog public, lesson gated.** No data is exposed by a public catalog; the gate
  starts where per-user state starts.
- **Seed covered four levels, C1/C2 left empty** so the empty state is real.
- **Reseeding is now safe.** Words are identified by `(lessonId, term)`, so content
  updates no longer orphan a learner's progress. Proven by a test that reseeds twice
  against a real database. The sharp edge that remains: renaming a `term` is
  destructive by design, now written into `CONTENT.md`.

## 6. The real finding: the sprint is empty for four days

Six points were delivered on the first day of a five-day sprint. The estimate scale
(3 points ≈ one working day) and the capacity (2 stories) were set from a sample of
sprints that each finished inside a day. So the plan was not wrong — it was too
small, and it will keep being too small until the scale is recalibrated.

Three honest options, in my order of preference:

1. **Call Sprint 2 now, run review and retro, start Sprint 3 with the content work.**
   The content batch is the true blocker for S-005 and S-006, and it needs the days
   that would otherwise be idle.
2. **Pull S-005 into this sprint**, which the plan allows only with your explicit
   agreement. It adds a third model and a third story on top of a sprint that has
   not yet released; it also breaks the "max one change of scope" discipline that
   just started working.
3. **Hold the sprint open and do nothing.** Cheapest, and wastes the only week where
   the team is idle and the content blocker is known.

My recommendation is 1. Shipping a release and starting content beats a third story
in a sprint whose increment has not shipped yet.

## 7. Decisions waiting on you

1. **Release** — Option A is approved but not wired: no `.releaserc`, no release
   workflow on `main`. **Nothing can be tagged until it lands**, so v0.2.0 is blocked
   on one PR, not on a decision any more.
2. **Content owner** — 30 lessons / 300 words before Sprint 3. The brief and the
   review checklist exist (`ai-team/CONTENT.md`); nobody owns the writing yet.
3. **Vercel** — the deploy job still skips. Demo is local plus screenshots. Either add
   the three secrets or accept skip-until-launch.
4. **Call the sprint** — option 1, 2 or 3 above.

## 8. Top risks

| Risk | Impact | State |
|---|---|---|
| No release mechanism on `main` | v0.2.0 cannot be cut; nothing is shipped | approved, one PR outstanding |
| Content is still 64 sample words | S-005 needs distractors, S-006 needs volume; Sprint 3 has nothing to build on | open, no owner |
| Estimate scale is too generous | every sprint will under-plan capacity | evidenced by this sprint |
| Business guardrails UNKNOWN | audience decides content depth and level range | unchanged since Sprint 1 |
| No production deploy | no real users, so no product signal | accepted this sprint |

## 9. Release

**Not released.** Sprint 2 would be **v0.2.0** under the approved semantic-release
flow: the `feat(S-004)` commit on `main` is exactly the commit that produces it. No
manual tag was created, per the channel rule.

## 10. What I could not verify

- The UI claims — screenshots, axe runs, keyboard walk, sticky indicator — are the
  Tech Lead's evidence in `ai-team/stories/S-004-vocab-lesson/`. I verified commits,
  CI runs, issues and tags, not the rendered pages.
- Real screen-reader output, 200% zoom, a physical 320px device, and concurrent
  double-marking under load: unverified by anyone.
