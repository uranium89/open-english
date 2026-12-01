# S-004 — review

Date: 2026-12-01 · Branch: `story/S-004-vocab-lesson` · Reviewer: Tech Lead (self-review)

## Acceptance criteria

| AC | Evidence | Status |
|---|---|---|
| 1. Every word shows term, meaning and example (or a visible fallback) | `LessonView`; unit test asserts the fallback text for a word without an example | pass |
| 2. Marking persists across reload and moves the count | Playwright: `3 of 8` → reload → `3 of 8`; `wordProgress` rows | pass |
| 3. Unmarking removes it from the count | Unit + integration tests; browser `3 → 2` | pass |
| 4. Completion recorded once when the last word is marked | `recordCompletionIfFinished` + upsert with `update: {}`; integration test asserts one row and a frozen `completedAt` | pass |
| 5. Returning later still shows complete with all words marked | Browser: reload after completion keeps banner and 7/8 pressed (one was unmarked on purpose) | pass |
| 6. Signed out → sign in → return to the same lesson | Browser redirect shows the encoded `callbackUrl`; sign-in lands back on the lesson | pass |
| 7. Keyboard-only toggle is reachable, labelled, state announced | Real `button`, `aria-pressed`, name includes the word; Space toggles and keeps focus | pass |
| 8. Reseed preserves progress, no lost or doubled count | `tests/integration/reseed.test.ts` runs the real seed twice; ids and progress rows identical | pass |

## Decisions worth knowing

- **One scrollable page with a sticky indicator.** The layout question was closed
  at kickoff; the sticky bar is `sticky top-0`, not a fixed overlay, so it never
  covers content and needs no scroll math.
- **Completion is derived from `LessonCompletion`, not counted at render.** The
  page reads the row; S-006 will read the same table.
- **Unmarking is allowed after completion and never deletes the completion.** The
  banner says so explicitly, so a learner is not surprised when the count drops
  and the lesson stays "complete".
- **`aria-disabled` instead of `disabled` while the server action runs.** A
  disabled button blurs itself the moment it is activated, which drops a keyboard
  user to the top of the document after every toggle. Found while verifying AC 7
  in a browser; the unit test now guards it.
- **Dropped `Word(lessonId, order)` unique, added `Word(lessonId, term)`.** Two
  passes for reordering buys nothing; term is the identity the seed needs.

## AC 8 — what changed and what it costs

Reseeding is now an upsert by `(lessonId, term)` plus a delete of terms that left
the seed file. Costs:

- A term is now identity. **Renaming a word in the seed file deletes the old row
  and creates a new one**, taking its progress with it. That is the correct
  reading of "this word no longer exists", but it means content edits that rename
  terms are destructive. Worth a line in the content brief before real content
  lands.
- Reordering words is now allowed and safe, but it does not touch progress (as
  intended — progress is per word, not per position).

## Risks / things to watch

- **Authorisation is tested, not reviewed by a second person.** The security note
  is in `security.md`; QC Lead review would strengthen it.
- The toggle does one round trip per word. At 8 words that is fine; at 20 it would
  want optimistic updates. Explicitly not built.
- `WordProgress.updatedAt` is bumped on every re-mark, which is what the Sprint 3
  streak needs. It is not currently surfaced anywhere.
- Server actions are the only mutation path; there is no REST endpoint to keep in
  sync.

## What is not proven

- Screen-reader announcement was not heard, only modelled through ARIA attributes
  and axe (with contrast enabled).
- 200% zoom / 320px were not checked; 390px was.
- No load or concurrency test. Two simultaneous marks of the same word rely on the
  unique constraint plus upsert, which should be safe, but it is not exercised
  under contention.

## Done definition

All DoD lines are ticked in `story.md` once CI is green on the PR and `main` is
re-checked green after the merge; the report names both.
