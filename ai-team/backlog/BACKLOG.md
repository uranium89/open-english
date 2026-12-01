# Backlog

Last groomed: 2026-12-01 (Scrum Master) — all four open stories rewritten with
Definition of Done, non-goals, technical notes and open questions.
Sprint 2 started 2026-12-01, ends 2026-12-07. See `ai-team/sprints/sprint-02/`.

| ID | Title | Status | Priority | Risk | WSJF | Sprint |
|---|---|---|---|---|---|---|
| S-001 | Design foundation (theme, tokens, base layout) | Done | high | low | — | 1 |
| S-002 | User can sign up and log in | Done | high | high | — | 1 |
| S-003 | Browse lesson catalog by level | **In Progress** | high | low | 3.2 | 2 |
| S-004 | Complete a vocabulary lesson | Ready | high | low | 2.25 | 2 |
| S-005 | Practice exercise with instant feedback | Ready | medium | low | 2.0 | 3 (not committed) |
| S-006 | Track learning progress | Ready | medium | low | 1.8 | 3 (not committed) |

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
