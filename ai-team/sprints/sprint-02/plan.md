# Sprint 2: Lesson catalog + vocabulary lesson

**Status:** Started 2026-12-01. Target end: **Monday 2026-12-07** (5 working days).
Owner of the plan: Scrum Master. Product decisions: Product Owner (recorded below).

## Sprint goal
A learner can find lessons matched to their CEFR level and study one to completion,
with their progress actually stored.

If the sprint ends with the catalog browsable but the lesson not completable, the
goal is **not** met — the lesson is the value, the catalog is the enabler.

## Duration and cadence
- **5 working days**, 2026-12-01 → 2026-12-07. There was no cadence before this;
  one week is the default and becomes the baseline to adjust against after this
  sprint, not a guess presented as data.
- Capacity: **2 stories = 6 points**, estimated 2026-12-01 (S-003 3, S-004 3).
  Sprint 1 has no estimates and no dates, so there is still no velocity to plan
  against; the 6 points are a first baseline, and the sprint review records the
  first real velocity number this project has had.
- **One non-story slot**, capped, and it must be named in the board to be used.
  It is currently unassigned. Sprint 1's CI work was real effort that appeared in
  no plan; that is what this slot prevents.

## Ordered stories (WSJF order, set by the Product Owner)

| Order | Story | Commitment | WSJF | Owner |
|---|---|---|---|---|
| 1 | S-003 Browse lesson catalog by level | **Must** | 3.2 | Tech Lead (Designer Lead on empty state + filter) |
| 2 | S-004 Complete a vocabulary lesson | **Should** | 2.25 | Tech Lead (QC Lead on authorisation tests) |
| 3 | S-005 Practice exercise | **Not committed** | 2.0 | — |
| 4 | S-006 Track learning progress | **Out — Sprint 3** | 1.8 | — |

S-003 leads on enablement rather than user value: it creates the schema and the
level taxonomy the other three need.

**Ruling on S-005 as "stretch":** it stays uncommitted. A third story carrying its
own schema change, in the first sprint after a red trunk, is how a sprint gets
overloaded. It can only be pulled in if **both** S-003 and S-004 are merged and
green by end of day 3 (2026-12-03), and only with the stakeholder's agreement —
not by silent default. If it is pulled, S-006 still does not move.

## Decisions closed at planning (from the Product Owner)

| Question | Decision |
|---|---|
| Catalog public or behind login? | **Public catalog; a lesson requires sign-in** |
| Level taxonomy | **CEFR A1–C2** |
| Empty levels | **Shown, with the empty state** |
| When is a lesson complete? | **All words marked learned — no partial credit** |
| Marking a word twice | **Idempotent, never double-counts** |
| Content source | **Seed from `prisma/seed/lessons.json`** |
| Seed coverage | **A1, A2, B1, B2 seeded with 2 lessons each (~64 words); C1 and C2 left empty on purpose** |
| CEFR label format | **Code then label:** `A1 — Beginner`, `B1 — Intermediate` |
| Lesson page layout | **One scrollable page with a sticky "3 of 8 learned" indicator. No stepper.** |
| Does unmarking revoke completion? | **No — completion is recorded once and is sticky.** Unmarking only moves the learned count. |

The seed shape settles the empty state honestly: C1 and C2 are genuinely empty, so
the empty state is exercised by real data rather than staged — while four seeded
levels still make the grouping and the filter worth looking at.

Seed coverage was tightened from the earlier "2 levels × 3 lessons" at kickoff:
the same content volume spread across four levels demonstrates grouping and
filtering far better, and costs no more authoring. This is what S-003 was
instructed to build, so the plan follows the story rather than the reverse.

## Canonical schema names (S-003 and S-004 both build against this)

`Lesson { id, slug, title, level, description?, order }`
`Word { id, lessonId, term, meaning, example?, order }`
`WordProgress { id, userId, wordId, learnedAt, updatedAt }` — unique `(userId, wordId)`; `updatedAt` is required by the S-006 streak (a day counts on partial study, not only completion)
`LessonCompletion { id, userId, lessonId, completedAt }` — unique `(userId, lessonId)`
`PracticeAttempt` — only if S-005 is pulled in.

S-003 owns `Lesson`/`Word` and the seed. S-004 owns `WordProgress`/`LessonCompletion`.
The Product Owner proposed `LessonProgress`; `WordProgress` is used instead because
the row is per word, and the name should not imply a per-lesson row that S-006
would then read incorrectly. Enterprise Architect Lead may veto at story start —
this is called out in S-003's kickoff, not left to be discovered mid-migration.

## Deliberately still open (not blocking Sprint 2)
- S-005 distractor sourcing and retry policy — needs an owner before Sprint 3.
- S-006 streak is **defined, not open** (Product Owner, kickoff): a day counts when
  at least one word is marked learned or one practice answer is submitted; day
  boundaries use the learner's stored timezone with UTC timestamps; a missed day
  breaks the streak, no freeze. It stays out of Sprint 2 because it reads events
  from both S-004 and S-005, not because the definition is missing. This requires
  **S-004 to persist a per-word timestamp (`WordProgress.updatedAt`)**, not a bare
  boolean — passed to S-004 at kickoff.

## What the stakeholder can try
- After S-003: open the catalog, see lessons grouped by A1–C2, filter to a level,
  and see a real empty state for an unseeded level.
- After S-004: sign in, open a lesson, read words with meanings and examples, mark
  words learned, watch the count move, finish, come back and find it complete.

## Release — contradiction found, needs one decision
Two rules currently disagree and both are in force:
- This channel's rules: **semantic-release only**, never edit version/CHANGELOG/tags by hand.
- `PROCESS.md` and this plan: one **manual** tag per sprint (`v0.2.0`) at review.

Checked on `main` at `b647af9`: there is **no** `.releaserc`, no semantic-release
dependency, and no release workflow — only `quality.yml` and `deploy.yml`. `version`
is still `0.1.0` and the only tag is `v0.1.0`. So today **neither** mechanism can
produce a release: semantic-release is not installed, and the channel rule forbids
the manual tag the plan describes.

**Resolved in writing, not yet in code:** `PROCESS.md` now says semantic-release
produces the release and that PR titles are `type(S-XXX): subject` — the convention
change is the actual fix, because the story PRs are what land on `main` and their
current titles (`S-003: …`) would make semantic-release release nothing while
reporting success. `decisions/DEC-002-release-mechanism.md` carries the ready config
(`.releaserc.json`, `release.yml` with `fetch-depth: 0`, and an optional PR-title
check). Wiring it is the named consumer of the one non-story slot.

Until it is wired, Sprint 2 can still reach its goal — it just cannot be *released*,
which is exactly the kind of gap that should not be discovered at review.

## Sizing — added 2026-12-01

Estimates now exist: `sp` labels on the issues, basis in `BACKLOG.md` § Sizing basis.
Scale: 3 points ≈ one working day at the pace this team has actually shown (S-001,
S-002, S-003 each landed in about a day). S-004 = 3, S-005 = 3, S-006 = 5.

Honest limit: only S-003 was sized against observed work, and it was sized *after* it
shipped. The rest are analogy. That is enough to start measuring velocity and not
enough to trust for long — re-check at the next refinement, and if S-004 lands in half
a day, the scale is pessimistic.

## Sprint Definition of Done (retro action R2)
- Story PRs green on **all** CI checks before acceptance.
- `main` green after each merge — re-checked, not assumed.
- Each story folder has `test-result.md`, `review.md`, screenshots.
- Any risk accepted in the review names the command that proves it, or is marked unverified.
- Sprint 2 retro written before Sprint 3 planning.

## Risks / blockers

| Risk | Impact | Mitigation |
|---|---|---|
| No `Lesson`/`Word` model exists | S-004 cannot start; S-003 grows | S-003 owns schema; seed stays sample data |
| Migration on the critical path | Broken migration blocks both stories | First task in S-003; `prisma migrate deploy` proven from a clean DB |
| S-003 swells into catalog + CMS + content | Sprint slips | Authoring UI is an explicit non-goal |
| Schema naming churn after migrations land | S-004 rework | Names fixed above; Architect veto only at story start |
| Business guardrails UNKNOWN | Content depth may miss the real audience | Thin seed; revisit when the audience is known |
| No Vercel secrets | No public URL to demo | Accepted this sprint; demo is local + screenshots |
| Node 20 deprecation on two actions | CI breaks later | Only consumer of the non-story slot |

## Open asks for the stakeholder (raised by the Product Owner)
1. **Content sourcing** — who writes real lesson text after the ~64-word seed? This
   is what stops Sprint 3 dead, not Sprint 2.
2. **Vercel secrets** — add them, or confirm skip-until-launch.
3. Sprint end date is now set by default above; correct it if the real cadence differs.
