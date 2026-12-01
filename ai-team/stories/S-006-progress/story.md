Status: Ready
Priority: medium
Risk: low
Type: feature
Sprint: 3 (tentative)

# S-006: Track learning progress

As a learner, I want to see my completed lessons and streak, so that I stay motivated.

## Why last
It reports on facts the other stories create. Built earlier, it would invent a
second source of truth for completion and drift from S-004.

## Scope

In scope:
- A progress page: completed lesson count, total lessons, and current streak in days.
- A list of completed lessons, most recent first.
- An encouraging empty state for a new learner.

Out of scope (explicit non-goals):
- No charts, heatmaps, or weekly goal setting.
- No badges, points, or notifications.
- No cross-device sync beyond what the database already gives.
- No streak repair or freeze tokens.

## Acceptance Criteria

1. Given completed lessons, When I open progress, Then the completed count and total lesson count both display.
2. Given completed lessons, When I open progress, Then they are listed with the completion date, newest first.
3. Given activity on consecutive days, When I open progress, Then the streak shows the current run of consecutive days.
4. Given I missed yesterday, When I open progress, Then the streak is 0 (or 1 if I was active today) — not a stale number.
5. Given no activity at all, When I open progress, Then an encouraging empty state shows, and it is not a bare "0".
6. Given I am signed out, When I open progress, Then I am sent to sign in.
7. Given a screen reader, When counts update, Then they are read as text, not as an unlabelled number.

## Technical notes

- Completed count and list come from `LessonCompletion` (S-004). Do not recount from `WordProgress`.
- **Streak definition must be written into the code as a named function with tests**, because AC 3/4 are famously ambiguous. Working definition: a "day of activity" is any day with a `LessonCompletion.completedAt` or `PracticeAttempt.createdAt`; streak = consecutive days ending today or yesterday; computed in the user's local timezone, defaulting to the server timezone when unknown.
- Timezone: store UTC, compute the day bucket from a configurable zone. Do not use `new Date().getDate()` — that is the classic bug here.

## Definition of Done

- [ ] Acceptance criteria 1–7 pass, evidence in `test-result.md`.
- [ ] Unit tests for streak: consecutive days, gap of one day, gap of many, activity today only, no activity, and a case that crosses midnight in a non-UTC zone.
- [ ] `npm run lint`, `npm run test`, `npm run build` pass locally.
- [ ] Screenshots: progress with data, empty state, mobile.
- [ ] PR from `story/S-006-progress`, `Closes #1`, CI green on PR, `main` green after merge.
- [ ] BACKLOG.md and story file updated to Done.

## Open questions — answered at kickoff (Product Owner, 2026-12-01)

1. **Is a streak worth it now?** **Yes — it ships with S-006 in Sprint 3.** If it exceeds the sprint, split the streak into its own story rather than dropping it silently.
2. **Definition of "activity".** **Any word marked learned, or any practice answer submitted — not only a completed lesson.** A learner who studies half a lesson did work; a streak that only counts finished lessons punishes partial effort and reads as broken. This means the streak reads `WordProgress.updatedAt` as well as `LessonCompletion` and `PracticeAttempt`, so **S-004 must persist a per-word timestamp**. Requirement passed to S-004 at kickoff.
3. **Timezone source.** **Browser-detected per request, stored on the user, no settings UI.** Timestamps stay UTC; the day bucket is always derived in the user's zone.

Note: this supersedes the "lesson completions or practice attempts" working definition above, which would have under-counted partial study days.

## Dependencies / risks
- Depends on S-004 (`LessonCompletion`) and, if activity includes practice, S-005 (`PracticeAttempt`).
- Risk: streak/timezone is the most likely place for a subtle bug that survives review. Tests before UI.
