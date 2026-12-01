# S-004 — security note: progress isolation

Date: 2026-12-01 · Owner: Tech Lead

## What the risk is

S-004 is the first story that stores per-user data. A bug here means one learner
sees or changes another learner's progress. That is a data-leak class bug, not a
cosmetic one, and it is silent: the page looks right either way.

## How the code is structured to make it hard

1. **The user id is never accepted from the client.** The word toggle is a server
   action; it calls `requireLessonUser()`, which reads the session and, if there is
   no user, redirects to sign-in. The action payload is `{ wordId, learned, slug }`
   only — there is no place to put a user id even if a caller tried.
2. **Every query is scoped by that id.** `setWordLearned`, `readProgress` and
   `getLessonForUser` all take `userId` and filter on it. There is no
   "find progress by word id and return it" path.
3. **Writes are scoped, not overwritten.** Unmarking is
   `deleteMany({ where: { userId, wordId } })`, so it can only remove the caller's
   own row. Completion uses the `(userId, lessonId)` unique key.
4. **The page itself is signed-in only.** `/lessons/[slug]` calls
   `requireLessonUser()` before any query, so an anonymous request never reaches
   the progress reads.

## What proves it

`tests/integration/progress.test.ts` runs against a real database:

| Test | Asserts |
|---|---|
| "does not show user B's progress to user A" | B marks a word; A's view reports `0 of 3` and no learned words |
| "unmarking as user A leaves user B's row untouched" | both mark the same word; A unmarks; B's row still exists |
| "cannot complete a lesson on another user's behalf" | A marks all words; only A gets a `LessonCompletion` row |
| "returns null for a lesson that does not exist" | no accidental full-table read |

Plus `tests/unit/lessons/session.test.ts` covers the signed-out redirect and the
session-without-a-user case.

## Residual risks

- **No rate limiting** on the toggle. It is cheap and idempotent, and the story
  explicitly defers this. A malicious signed-in user can still hammer it; that is
  a load concern, not a data-isolation one.
- **Cascade deletes**: deleting a user or a word removes progress rows. That is
  intended, but it means content deletion is destructive. AC 8 is what keeps
  reseeding from doing this by accident.
- Authorisation is covered by tests, not by a second pair of eyes: no independent
  reviewer has read this story yet.
