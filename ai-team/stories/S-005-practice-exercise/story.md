Status: Ready
Priority: medium
Risk: low
Type: feature
Sprint: 3 (tentative)

# S-005: Practice exercise with instant feedback

As a learner, I want to answer practice questions and get immediate feedback, so that I can learn from mistakes.

## Why then and not now
It needs words that a learner has already studied to be worth anything, so it
follows S-004. Putting it in Sprint 2 next to S-003+S-004 would be three stories
in a two-story sprint, with a schema change on the critical path in each.

## Scope

In scope:
- A practice exercise attached to a lesson, using that lesson's words.
- One question type: multiple choice (term → meaning, 4 options).
- Immediate correct/incorrect feedback, revealing the correct answer on a miss.
- End-of-exercise score.

Out of scope (explicit non-goals):
- No typo typing answers, no audio, no matching pairs, no drag-and-drop.
- No adaptive difficulty or question selection algorithm beyond a shuffle.
- No timer or leaderboard.
- No anti-cheat — this is practice, not an exam.

## Acceptance Criteria

1. Given a lesson with at least 4 words, When I open practice, Then I get one multiple-choice question per word with 4 distinct options and exactly one correct.
2. Given I choose an answer, When it is submitted, Then correct/incorrect shows immediately, before I can move on.
3. Given a wrong answer, When feedback shows, Then the correct option is identified.
4. Given all questions answered, When the exercise ends, Then a score (`correct / total`) is shown.
5. Given the same lesson opened twice, When the exercise starts, Then option order differs between attempts (so answers cannot be memorised by position).
6. Given keyboard-only use, When I answer, Then options are reachable and selectable, and feedback is announced.

## Technical notes

- Distractors come from other words in the same lesson, falling back to same-level words when a lesson has fewer than 4.
- Generate the question set server-side and keep the answer key off the client payload until submitted — otherwise the correct answer is visible in devtools.
- Record the attempt (`PracticeAttempt { id, userId, lessonId, score, total, createdAt }`) so S-006 can count practice activity. Not required by these ACs, but schema is cheaper to add once here.
- Do not block on S-006; S-006 reads what exists.

## Definition of Done

- [ ] Acceptance criteria 1–6 pass, evidence in `test-result.md`.
- [ ] Unit tests: option generation has exactly one correct and no duplicate distractors; scoring; answer key not present in the client payload before submit.
- [ ] `npm run lint`, `npm run test`, `npm run build` pass locally.
- [ ] Migration committed; screenshots of correct feedback, wrong feedback, and final score.
- [ ] PR from `story/S-005-practice-exercise`, `Closes #6`, CI green on PR, `main` green after merge.
- [ ] BACKLOG.md and story file updated to Done.

## Open questions
1. **One question per word, or repeat until right?** Proposal: one per word, matching AC 4's simple score.
2. **Where does practice live** — a section of the lesson page, or its own route? Proposal: own route `/lessons/[slug]/practice`, so it can be resumed or linked.

## Dependencies / risks
- Depends on S-003 (`Word`, level grouping) and S-004 (per-user context).
- Risk: distractor generation is the only non-trivial logic; test it, don't hand-wave it.
