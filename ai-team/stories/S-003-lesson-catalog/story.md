Status: Done
Priority: high
Risk: low
Type: feature
Sprint: 2 (2026-12-01 → 2026-12-07)
Groomed: 2026-12-01 (Scrum Master)
Owner: Tech Lead

# S-003: Browse lesson catalog by level

As a learner, I want to browse lessons by CEFR level (A1–C2), so that I can find content matched to my skill.

## Why now
First story of Sprint 2. It also owns the **lesson data model**, which S-004, S-005
and S-006 all depend on. Nothing else in the backlog can be built honestly until
lessons exist as data.

## Scope

In scope:
- A catalog page listing lessons grouped by CEFR level (A1, A2, B1, B2, C1, C2).
- A level filter that narrows the list to one level, and a way back to "all".
- An empty state when a level (or the catalog) has no lessons.
- Lesson records in the database, with seed content for at least A1 and A2.

Out of scope (explicit non-goals):
- No lesson authoring/CMS UI. Content is seeded, not created in the app.
- No search, tags, difficulty sorting, or recommendations.
- No per-user personalisation — the catalog is the same for everyone.
- No lesson detail page beyond linking to it (S-004 builds that).

## Acceptance Criteria

1. Given the catalog page, When it loads, Then lessons are grouped by level with a visible heading per level.
2. Given the catalog, When I select level A1, Then only A1 lessons show and the selection is reflected in the URL (shareable/bookmarkable).
3. Given a level with no lessons, When I select it, Then an empty-state message names the level and offers a link back to all levels.
4. Given a lesson card, When I open it, Then I reach the lesson page for that lesson (a placeholder route is acceptable until S-004).
5. Given keyboard-only use, When I tab through the level filter, Then every option is reachable and operable with a visible focus ring.
6. Given a screen reader, When the catalog renders, Then the level groupings are announced as headings, not as visual-only styling.

## Technical notes

- **Schema (this story owns it):** `Level` as a plain string value (`A1`…`C2`) — no enum, because the Prisma provider must stay swappable to Postgres and the repo policy is no SQLite-only features. `Lesson { id, slug @unique, title, level, description?, order, words: Word[] }`. `Word { id, lessonId, term, meaning, example?, order }`.
- Seed via `prisma/seed.ts` with a handful of lessons per level; keep content obviously sample-data until real content is sourced.
- Server component for the list; the filter is a URL search param (`?level=A1`) so it needs no client state.
- Reuse the existing design tokens and layout from S-001 — no new primitives.
- **Migration is required** (first one since auth). Add `prisma migrate` script if absent; CI must not break on a missing migration.

## Definition of Done

- [x] Acceptance criteria 1–6 pass, with evidence in `test-result.md`.
- [x] Unit tests for the grouping/filter logic; at least one test proving an empty level renders the empty state.
- [x] `npm run lint`, `npm run test`, `npm run build` pass locally.
- [x] Migration committed and `prisma migrate deploy` works from a clean database.
- [x] Screenshots: catalog desktop + mobile, plus one empty state.
- [x] Accessibility: keyboard pass on the filter, headings correct — noted in `review.md`.
- [x] PR from `story/S-003-lesson-catalog`, `Closes #3`, all CI checks green on the PR.
- [x] `main` re-checked green after merge.
- [x] BACKLOG.md and this story file updated to Done.

Delivered: PR [#9](https://github.com/uranium89/open-english/pull/9), squash-merged as
`e790df3`. CI green on the PR (lint/test/build/audit, semgrep, gitleaks; deploy skipped
by design) and re-checked green on `main` after the merge. Issue #3 closed by the merge.

## Decisions closed at Sprint 2 kickoff (2026-12-01)

1. **Public catalog, no auth.** The lesson page behind it requires sign-in (S-004),
   so this story has no dependency on S-002.
2. **Content coverage:** seed **A1, A2, B1 and B2 — 2 lessons each, ~64 words total**
   in `prisma/seed/lessons.json`. C1 and C2 are left empty on purpose, so AC 3 is
   exercised against real absence rather than a staged state. Keep the volume bounded:
   ~64 words is the budget for this story, not a starting point to grow from.
3. **CEFR labels:** code first, then friendly label — `A1 — Beginner`.
4. **Canonical names**, fixed unless Enterprise Architect Lead vetoes at kickoff:
   `Lesson { id, slug @unique, title, level, description?, order }`,
   `Word { id, lessonId, term, meaning, example?, order }`.
   `WordProgress` / `LessonCompletion` belong to S-004.

## Kickoff — first tasks, in this order

1. Confirm or veto the schema names above with Enterprise Architect Lead. This is the
   only veto window; once the migration lands the names are fixed.
2. Add `Lesson`/`Word`, write the migration, prove `prisma migrate deploy` against a
   clean database — before any UI work.
3. Seed file + seed script.
4. Catalog UI on the seeded data.
5. PR with `Closes #3`; CI proves the gates.

## Dependencies / risks
- Depends on S-001 (done). No longer depends on S-002.
- Risk: migration + seed is more work than the ACs suggest. If it grows, split seeding
  into its own task rather than widening this story.
