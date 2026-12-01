# Backlog

Last groomed: 2026-12-01 (Scrum Master) — all four open stories rewritten with
Definition of Done, non-goals, technical notes and open questions.
Sprint 2 closed 2026-12-01 (6/6 points, no release). Sprint 3 open 2026-12-02 → 2026-12-08: release, content, practice. See `ai-team/sprints/sprint-03/`.

| ID | Title | Status | Priority | Risk | WSJF | SP | Sprint |
|---|---|---|---|---|---|---|---|
| S-001 | Design foundation (theme, tokens, base layout) | Done | high | low | — | 3 | 1 |
| S-002 | User can sign up and log in | Done | high | high | — | 5 | 1 |
| S-003 | Browse lesson catalog by level | Done | high | low | 3.2 | 3 | 2 |
| S-004 | Complete a vocabulary lesson | **Done** | high | low | 2.25 | 3 | 2 |
| S-005 | Practice exercise with instant feedback | **In Progress** | medium | low | 2.0 | 3 | 3 (pulled in) |
| S-006 | Track learning progress | Ready | medium | low | 1.8 | 5 | 3 (not committed) |

## Sizing basis (2026-12-01)

`sp` labels are on the issues. Scale: **3 points ≈ one working day at the pace this
team actually demonstrated**, measured rather than assumed — S-001, S-002 and S-003
each landed in roughly one day. 5 = one day plus a genuinely uncertain piece.

| Story | SP | Why |
|---|---|---|
| S-001 | 3 | one day, single concern |
| S-002 | 5 | auth plus threat model, rate limiting, 45 tests |
| S-003 | 3 | schema, migration, seed, catalog, tests — one day, confirmed |
| S-004 | 3 | same size as S-003; the only extra is the authorisation test |
| S-005 | 3 | one non-trivial piece (distractor generation), otherwise small |
| S-006 | 5 | streak plus timezone is the uncertain part |

S-003 was sized **after** it shipped, so it calibrates the scale rather than predicting
it. S-004…S-006 are forecasts by analogy and get re-checked at the next refinement — if
S-004 lands in half a day, the scale is pessimistic and the next plan should say so.

## Dependencies

- S-003 owns the `Lesson` / `Word` schema and the seed. S-004, S-005 and S-006 all depend on it.
- S-004 owns `WordProgress` / `LessonCompletion`. S-006 depends on it.
- S-005 should record `PracticeAttempt`.
- S-002 (auth) is a prerequisite for any per-user persistence.

## Decisions taken at Sprint 2 kickoff

- Catalog is public; a lesson requires sign-in.
- Content is seeded from `prisma/seed/lessons.json`: A1–B2, 2 lessons each (~64 words); C1/C2 empty on purpose.
- A lesson is complete when all its words are marked learned; completion is sticky and not revoked by unmarking.
- Marking is idempotent.
- S-005 is **not** committed to Sprint 2 and moves to Sprint 3 unless both Sprint 2 stories merge green by 2026-12-03 *and* the stakeholder agrees.

## Not yet written down (candidates, not committed)

- Public deployment + observability (currently no URL, no metrics).
- Vercel secrets so the deploy job stops skipping.
- Node 20 deprecation bump for `actions/checkout` and `gitleaks-action`.
- Content sourcing for real CEFR lesson content beyond the seed.

## Ready means

A story is Ready only when it has: a user story, testable acceptance criteria,
explicit non-goals, a Definition of Done, technical notes naming its data model,
and no unanswered question that would cause rework mid-sprint.

Stories: see `ai-team/stories/`.
