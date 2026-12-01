Status: Done
Priority: high
Risk: low
Type: feature
Sprint: 2 (2026-12-01 → 2026-12-07)
Groomed: 2026-12-01 (Scrum Master)
Owner: Tech Lead

# S-004: Complete a vocabulary lesson

As a learner, I want to study a set of words with meanings and examples, so that I can grow my vocabulary.

## Why now
Pairs with S-003, which creates `Lesson` and `Word`. This is the first story that
turns a catalog into something a learner actually finishes — and the first that
must persist per-user state. S-006's progress view is built entirely on what
S-004 records, so the recording model here is load-bearing.

## Scope

In scope:
- A lesson page showing the lesson's words with term, meaning and example sentence.
- "Mark as learned" per word, persisted per user.
- Completion state for the lesson once every word is marked learned.
- A visible progress indicator within the lesson (e.g. "3 of 8 learned").

Out of scope (explicit non-goals):
- No spaced repetition, lightning rounds, or review scheduling.
- No pronunciation audio, images, or translation to other languages.
- No editing lesson content from the app.
- No streak or cross-lesson statistics — that is S-006.

## Acceptance Criteria

1. Given a lesson, When I open it, Then every word shows term, meaning, and an example sentence (or a visible "no example" fallback rather than a blank).
2. Given a word, When I mark it learned, Then the state persists across reload and appears in the lesson progress count.
3. Given a marked word, When I unmark it, Then it is removed from the learned count (undo must exist — marking is not a one-way door).
4. Given all words marked, When the last one is marked, Then the lesson shows as complete and completion is recorded once (not once per reload).
5. Given a completed lesson, When I return later, Then it still shows complete with all words marked.
6. Given I am signed out, When I try to mark a word, Then I am sent to sign in and returned to that lesson afterwards.
7. Given the page is used keyboard-only, When I toggle a word, Then the control is reachable, labelled, and its state is announced.
8. Given I have marked words learned, When the sample content is re-seeded (`npm run db:seed`), Then my progress still points at the same words and no lesson shows a lost or doubled count.

AC 8 is not decoration. `prisma/seed.ts` currently does `deleteMany` + `createMany` for every lesson's words, so **every reseed mints new `word.id` values**. Today that is invisible because nothing references a word. The moment `WordProgress` exists, a reseed silently deletes every learner's progress — and it would happen on the first content update, in production, with no error.

## Technical notes

- **Schema (this story owns it):** `WordProgress { id, userId, wordId, learnedAt, updatedAt, @@unique([userId, wordId]) }` and `LessonCompletion { id, userId, lessonId, completedAt, @@unique([userId, lessonId]) }`. Use upserts so repeated clicks are idempotent.
- **Seed stability (AC 8) — required, not optional:** add `@@unique([lessonId, term])` to `Word` and rewrite the word part of `prisma/seed.ts` to upsert by `(lessonId, term)` instead of `deleteMany` + `createMany`. Delete only words that disappeared from the seed file. Keep `order` updated in place. The existing `@@unique([lessonId, order])` blocks reordering, so either drop it or write the rewrite in two passes — the migration must say which.
- **`WordProgress.updatedAt` is required by S-006** (the Sprint 3 streak counts a day with any word marked learned, not only a completed lesson). A bare `learnedAt` is not enough: unmark and re-mark must move the day.
- Derive lesson completion from `LessonCompletion`, not from counting rows at render time — S-006 will read this table.
- Server actions or route handlers, matching the auth story's existing pattern; re-validate session server-side, never trust a client-side user id.
- Rate/abuse: marking is cheap and idempotent; no extra control needed yet.
- Accessibility: use a real `button` with `aria-pressed`, not a styled checkbox without semantics.

## Definition of Done

- [x] Acceptance criteria 1–8 pass, evidence in `test-result.md`.
- [x] Unit tests for: mark, unmark, idempotent repeat, completion created exactly once, signed-out redirect, **and reseed-preserves-progress (AC 8)** — seed, mark words, reseed, assert the same rows are still marked.
- [x] `npm run lint`, `npm run test`, `npm run build` pass locally.
- [x] Migration committed; `prisma migrate deploy` from clean DB works (`20261201134214_add_progress_and_stable_words`, exercised by every integration-suite run).
- [x] Screenshots: lesson mid-progress, lesson complete, mobile view.
- [x] Security note: authorisation check that user A cannot read or write user B's progress — `security.md` plus four integration tests.
- [x] PR from `story/S-004-vocab-lesson`, `Closes #4`, CI green on PR, `main` green after merge.
- [x] BACKLOG.md and story file updated to Done.

Delivered: PR [#12](https://github.com/uranium89/open-english/pull/12), squash-merged as
`313882b` with the title `feat(S-004): complete a vocabulary lesson`. CI green on the PR
(lint/test/build/audit, semgrep, gitleaks; deploy skipped by design) and re-checked green
on `main` after the merge. Issue #4 closed by the merge.

## Open questions — answered at kickoff (Product Owner, 2026-12-01)

1. **Lesson page layout.** **One scrollable page with a sticky progress indicator ("3 of 8 learned"). No stepper.** A stepper adds next/back state and a decision per word for no benefit at 8–10 words, and it is harder to make accessible. Revisit only if lessons grow past ~20 words.
2. **Unmark before completion.** **Completion is recorded once and is sticky — unmarking does not revoke it.** Marking/unmarking stays allowed and only moves the learned count. S-006 reports completed lessons, and a count that can fall after the fact makes every downstream number untrustworthy.
3. **Signed-out behaviour.** **Redirect to sign-in and return to the same lesson.** No read-only mode: reconciling anonymous state at sign-in is a second storage path for one story.

## Dependencies / risks
- Depends on S-003 for `Lesson` and `Word`; cannot start coding before it merges.
- Depends on S-002 auth (done) for the session.
- **Required by S-006 (kickoff decision):** `WordProgress` must carry an `updatedAt` timestamp. The Sprint 3 streak counts any day a word is marked learned, not just completed lessons, so per-word timestamps are the data source. Do not model this as a boolean-only flag.
- Risk: the completion model is the foundation of S-006. If AC 4/5 change, S-006 changes with them — questions 2 and 3 are now decided, so changes need a Product Owner decision, not a mid-story call.
