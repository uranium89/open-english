# S-005 — review

Date: 2026-12-01 · Branch: `story/S-005-practice-exercise` · Reviewer: Tech Lead (self-review)

## Acceptance criteria

| AC | Evidence | Status |
|---|---|---|
| 1. One question per word, 4 distinct options, exactly one correct | `buildQuestions`; unit test asserts 4 options, distinct ids/texts, one correct; browser shows 4 options | pass |
| 2. Immediate correct/incorrect before moving on | per-answer server action; feedback appears before the `Next question` button enables | pass |
| 3. A miss identifies the correct option | feedback sentence names it and the option is marked `Correct answer` | pass |
| 4. Score at the end (`correct / total`) | `recordAttempt`; browser `You scored 4 of 8.`; row in `PracticeAttempt` | pass |
| 5. Option/question order differs between attempts | shuffled server-side per request; 3 loads gave 3 different first questions | pass |
| 6. Keyboard reachable, feedback announced | options are buttons; feedback in `role="status"`; focus moves to `Next question` | pass |

## Decisions taken (story's open questions)

1. **One question per word** — adopted the story's proposal. It matches a simple
   `correct / total` score and avoids a retry loop with its own state machine.
2. **Own route** `/lessons/[slug]/practice`, not a section of the lesson page —
   adopted the proposal. It is linkable, and the lesson page already carries the
   reading experience.

One extra small decision: the practice entry point is a `Practise these words`
button on the lesson page. Without it the route is unreachable except by typing
a URL.

## How the answer key stays off the client

The client receives `{ term, options: [{ id, text }] }`. A choice is graded by a
server action: correct iff the chosen option's id is the question's own word id.
No `correct` flag is ever rendered, and a test asserts the serialised payload has
no such field.

**Honest limit:** the rule "the correct option is the question's own word id" is
inferable from the code, so this stops casual inspection, not a determined
reader. The story's anti-cheat non-goal covers that; the requirement was that the
payload not contain the answer, which holds.

## Risk: shared `Button` change

This PR also fixes `Button`'s hover token (`hover:bg-accent` → `hover:bg-muted`).
It is not practice-specific: `--accent` is the brand blue in this palette, so
every outline/ghost button turned dark-on-blue on hover at ~3.2:1. The change is
two class strings and matches DESIGN.md's intent (accent = text/fill, muted =
hover surface). It does change the look of every outline button app-wide by one
hover state, so it is called out here rather than slipped in.

## Risks / things to watch

- **Attempts are append-only.** Finishing twice writes two rows; S-006 must decide
  whether it counts attempts or sessions. Nothing here prevents that.
- **Score is not persisted per answer**, only the total, per the story's schema.
  If S-006 ever needs per-question accuracy, that is a new table.
- Practice does not check that the learner has studied the words — any signed-in
  user can practise any lesson. Deliberate: practice is not an exam.
- No rate limit; each answer is one cheap read plus one write on finish.

## What is not proven

- Screen-reader announcement was modelled, not heard.
- 200% zoom / 320px not checked; 390px was.
- Hover contrast was verified by screenshot and computed styles, not by an
  automated rule (axe does not evaluate `:hover`); a visual-regression or
  storybook-based check would be the durable fix.
