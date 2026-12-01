# S-005 — test result

Date: 2026-12-01 · Branch: `story/S-005-practice-exercise` · Owner: Tech Lead

## Automated gates

| Command | Result |
|---|---|
| `npm run lint` (eslint + `tsc --noEmit`) | pass, no output |
| `npm run test` (vitest) | **119 passed**, 19 files — **25 new** for this story |
| `npm run build` (Next 16) | pass; `/lessons/[slug]/practice` is dynamic (ƒ) |
| `npm audit --omit=dev --audit-level=high` | 0 vulnerabilities |
| `semgrep scan --error` (`p/typescript`, `p/nextjs`, `p/secrets`) | 0 findings |

### New tests

- `tests/unit/practice/questions.test.ts` (10) — one question per word, four
  distinct options, exactly one correct; **no answer key in the payload**
  (serialised questions contain no `correct` field and options have only
  `id`/`text`); duplicate meanings never become duplicate options; fallback to
  same-level words when a lesson is short; graceful degradation below four
  words; option order differs between attempts; scoring.
- `tests/unit/practice/practice-runner.test.tsx` (7) — first question with four
  option buttons; miss shows "Not quite. The correct answer is “…”" plus
  `Correct answer` / `Your answer` markers; correct answer confirmed; nothing
  revealed before choosing; full run finishes with `score / total` and posts the
  answer set; feedback lives in a `role="status"` live region; axe clean.
- `tests/integration/practice.test.ts` (9, real migrated SQLite) — one
  four-option question per lesson word; null for unknown lesson; `checkAnswer`
  grades server-side and names the correct option; refuses a word from another
  lesson and an invented chosen id; `recordAttempt` stores the score for that
  user only, ignores invented/foreign word ids instead of inflating the score,
  and keeps users' attempt histories separate.

## Migration

`20261201135200_add_practice_attempts` — adds `PracticeAttempt`
(`userId`, `lessonId`, `score`, `total`, `createdAt`, index
`(userId, createdAt)`, cascading FKs). Applied cleanly; exercised on every
integration run by `prisma migrate deploy` against an empty database.

## Browser checks (Playwright, production build, real Chromium)

| Check | Result |
|---|---|
| Signed out on `/lessons/…/practice` | redirected to `/auth/sign-in?callbackUrl=%2Flessons%2Fa1-greetings-and-introductions%2Fpractice` |
| Sign in | returns to the practice page |
| First question | `Question 1 of 8`, **4 options** |
| Reload twice | first question differed across 3 loads (AC 5) |
| Wrong answer | `Not quite. The correct answer is “…”`, correct option marked, chosen option marked `Your answer` (AC 2/3) |
| Correct answer | `Correct.` (AC 2) |
| Focus after answering | lands on `Next question`, not the top of the page (AC 6) |
| Finish | `You scored 4 of 8.`, `PracticeAttempt` row written with score 4 / total 8 (AC 4) |

Axe with **`color-contrast` enabled** (no rules disabled) on the question, wrong
feedback, correct feedback, score and mobile states: **0 violations** each.

## A real defect found by looking at the screenshot

The first render put the correct option on a solid blue fill with red text. Two
causes, both fixed:

1. `bg-primary/10` renders **solid** primary in this palette — the CSS variables
   have no `<alpha-value>` placeholder, so Tailwind drops the modifier. Options
   now use full tokens (`bg-secondary`, `border-2`).
2. `hover:bg-accent` in `Button` was a contrast failure everywhere: `--accent`
   is the brand blue, so an outline button turned dark-navy-on-blue (~3.2:1) as
   soon as the pointer rested on it. Outline and ghost hover now use
   `bg-muted`. This was invisible to axe (it does not evaluate `:hover`) and
   invisible in jsdom. **It affects every outline/ghost button in the app**,
   including the lesson page's word toggles.

## Screenshots

- `screenshots/practice-question.png` — a question, four options
- `screenshots/practice-wrong-feedback.png` — wrong answer, correct option named
- `screenshots/practice-correct-feedback.png` — correct answer
- `screenshots/practice-score.png` — final score
- `screenshots/practice-mobile.png` — 390px
- `screenshots/practice-option-hover.png` — hover contrast evidence

## Not checked

- Real screen-reader output; ARIA attributes and axe only.
- 200% zoom and a physical 320px device.
- Concurrent submissions (two tabs finishing the same lesson) — each writes its
  own attempt row, which is intended, but it is not exercised.
