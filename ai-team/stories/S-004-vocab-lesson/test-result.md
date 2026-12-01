# S-004 — test result

Date: 2026-12-01 · Branch: `story/S-004-vocab-lesson` · Owner: Tech Lead

## Automated gates (the commands CI runs)

| Command | Result |
|---|---|
| `npm run lint` (eslint + `tsc --noEmit`) | pass, no output |
| `npm run test` (vitest) | **94 passed**, 16 files — **23 new** for this story |
| `npm run build` (Next 16, Turbopack) | pass; `/lessons/[slug]` is dynamic (ƒ) |
| `npm audit --omit=dev --audit-level=high` | 0 vulnerabilities |
| `semgrep scan --error` (`p/typescript`, `p/nextjs`, `p/secrets`) | 0 findings |

### New tests

Unit (`tests/unit/lessons/`):

- `session.test.ts` — signed-in user id; signed-out redirect to
  `/auth/sign-in?callbackUrl=…`; a session without a user id counts as signed out.
- `lesson-view.test.tsx` — every word shows term, meaning, example **or the
  visible "no example" fallback**; learned count and `role="progressbar"` agree;
  each toggle is a real `button` with `aria-pressed` and a name containing its
  word; completion banner only when complete; **buttons are never `disabled`**
  (a disabled focused button blurs itself and loses a keyboard user's place);
  axe with no serious/critical violations.

Integration (`tests/integration/`, real SQLite database, `prisma migrate deploy`
on a temp file):

- `progress.test.ts` (10 tests) — mark, unmark, idempotent repeat (one row,
  `updatedAt` moves), completion created **exactly once** and `completedAt` does
  not move on repeat, completion stays after unmarking, unknown word rejected,
  and four authorisation tests: user A sees none of B's progress, A's unmark
  leaves B's row, A cannot complete a lesson for B, missing lesson returns null.
- `reseed.test.ts` (3 tests) — AC 8, below.

## Migration

`20261201134214_add_progress_and_stable_words`

- creates `WordProgress` (`@@unique([userId, wordId])`, index on `userId`,
  `learnedAt`, `updatedAt`) and `LessonCompletion`
  (`@@unique([userId, lessonId])`, index on `userId`);
- **drops** `Word_lessonId_order_key` and **adds** `Word_lessonId_term_key`.

Dropping `(lessonId, order)` is the choice the story asked for: keeping it would
force a two-pass reorder (park rows on negative offsets, then set final orders).
`(lessonId, term)` is what identity actually needs, and `order` is now free to be
updated in place.

Applied to the dev database without data loss (8 lessons, 64 words before and
after). `prisma migrate deploy` from an empty database is exercised on every run
of the integration suite, because `createTestDatabase()` does exactly that.

## AC 8 — reseed preserves progress (the point of the story)

`prisma/seed.ts` no longer deletes and re-creates words. It upserts by
`(lessonId, term)`, updates `order` in place, and deletes only terms that
disappeared from the seed file.

Proof is a test, not a claim: `tests/integration/reseed.test.ts` runs the **real**
`prisma/seed.ts` (via the same `node --experimental-strip-types` command as
`npm run db:seed`) against a real database.

1. Seed, capture every `word.id` for `a1-greetings-and-introductions`, mark two
   words for a user.
2. Re-run the seed script.
3. Assert the `{ id, term }` list is **identical**, the two `WordProgress` rows
   still point at the same words, and a further double reseed does not double the
   counts.
4. Insert a word that is not in the seed file with progress attached, reseed, and
   assert only that word is deleted (its progress cascades; the real progress is
   untouched).

Manual confirmation on the dev database: after `npm run db:seed` the script
printed `0 created, 64 updated in place, 0 removed`, and the row id for `hello`
was byte-identical before and after.

## Browser checks (Playwright, production build, real Chromium)

| Check | Result |
|---|---|
| Signed out on a lesson | redirected to `/auth/sign-in?callbackUrl=%2Flessons%2Fa1-greetings-and-introductions` |
| Sign in | returns to the same lesson; `0 of 8 learned` |
| Mark three words | `3 of 8 learned` |
| Reload | still `3 of 8 learned` (AC 2) |
| Scroll | sticky indicator still visible (AC 1 layout) |
| Keyboard: focus a toggle, press Space | count moves `3 → 2`; focus **stays on that button** with `aria-pressed=false` (AC 7) |
| Mark all eight | `8 of 8 learned`, "Lesson complete." shown (AC 4) |
| Unmark one after completion | `7 of 8 learned`, banner **still shown** (sticky completion) |
| Reload after completion | banner still shown, 7 pressed buttons (AC 5) |

### Accessibility

`axe.run` with **`color-contrast` enabled** (no rules disabled) on the mid-progress,
complete and mobile states: **0 violations** each. The S-003 lesson (green only
because contrast was off) is why this run does not disable it.

## Screenshots

- `screenshots/lesson-mid-progress.png` — desktop, 3 of 8
- `screenshots/lesson-complete.png` — desktop, complete
- `screenshots/lesson-mobile.png` — 390px
- `screenshots/lesson-sticky-scrolled.png` — indicator pinned after scrolling

## Not checked

- 200% zoom and a physical 320px device.
- Real screen-reader output (NVDA/VoiceOver); state changes are asserted through
  ARIA attributes and axe, not by listening to a screen reader.
- Rate limiting under load — deliberately out of scope per the story.
