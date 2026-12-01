# Sprint 1 Retrospective

Date: 2026-12-01
Facilitator: Scrum Master
Sprint: 1 (goal: design foundation + email/password auth) → released as **v0.1.0**

Sprint 1 had no retrospective at the time; this one is run retroactively from the
commits, the review, and the CI history. That gap is itself item R1 below.

## 1. What the data says

| Signal | Value | Reading |
|---|---|---|
| Stories committed / Done | 2 / 2 (S-001, S-002) | Goal met, nothing carried over |
| Blocked stories | 0 | No impediments surfaced in sprint |
| Review loops | 0 | Both stories passed acceptance first time |
| Defects found after Done | 0 | No rework inside the sprint |
| Story PRs merged | 1 (#7) + 1 direct-to-main exception (S-001) | Process rule arrived mid-sprint |
| Non-story work merged | 2 commits + PR #8 (CI gates, deploy preflight) | Real effort, uncounted |
| Tests in repo | 45 passing, 8 files, all `tests/unit/auth/*` + app shell | Coverage is exactly Sprint 1's scope; zero tests exist for any backlog story |
| `main` CI state when the review was written | **red** (audit, semgrep, deploy) | Review declared done while a gate was failing |

**Velocity:** 2 stories in under one day of wall-clock. That number is not a
usable baseline — one sprint, one day, no story points. Sprint 2 is planned on
**story count (2)**, not on a velocity figure we do not have. We start measuring
properly from Sprint 2.

## 2. Keep

- **Two-story sprints with an explicit ordering gate.** S-001 → S-002 (design before UI) worked: the auth story inherited tokens and layout instead of inventing its own.
- **Evidence per story.** `test-result.md`, `visual check`, `security.md`, `review.md` under each story folder made acceptance checkable without re-reading code.
- **Acceptance docs written before merge.** The S-002 threat model and ADR-005 were useful at review time, not created afterwards as paperwork.
- **One PR per story.** After the rule landed, PR #7 was reviewable as a unit and squash-merged to one commit.
- **Honest risk register.** RISKS.md named the Prisma advisories and the scanner gap before they became a problem. The register was right; the gate that should have enforced it was not connected yet.

## 3. Stop

- **Declaring Done while `main` is red.** The review shipped with audit, semgrep and deploy failing. Cheap to fix, but it cost a second PR (#8) and a second review cycle right after a release.
- **Accepting risk in prose without a gate that checks it.** The review accepted "4 high advisories, dev-only, not shipped". That was wrong — `prisma` is `devOptional`, so `--omit=dev` audits it. A written risk acceptance nobody verifies rots.
- **Uncounted infrastructure work.** CI scaffolding, deploy preflight and the lockfile fix were real effort that appeared in no plan. Two sprints of this pattern would make the plan meaningless.
- **`Ready` meaning "written down".** S-003…S-006 were all marked Ready with three one-line acceptance criteria each, no Definition of Done, no data model, no content source. They were not ready; they were titled.

## 4. Start

- **A Definition of Done that includes `main` green.** Every story, every gate, on the merge commit. Not "gates pass locally".
- **A retro at the end of each sprint**, before the next plan, not after.
- **Grooming before planning, with the data model in view.** The largest Sprint 2 risk found in grooming is that no `Lesson`, `Word` or progress table exists — four stories assume one.
- **Count non-story work explicitly** as a capacity line in the plan ("infra / process"), so it can be protected against or reduced on purpose.

## 5. Action items

| ID | Action | Owner | When |
|---|---|---|---|
| R1 | Retro is written and published before the next sprint plan | Scrum Master | Sprint 1 close (done) |
| R2 | Add a Definition of Done to `PROCESS.md`; it includes "CI green on `main` after merge" | Tech Lead | before Sprint 2 start |
| R3 | Any risk accepted in a review must name the command that proves it, or be marked unverified | QC Lead | Sprint 2 review |
| R4 | Groom S-003…S-006 with DoD, non-goals and open questions (done in this pass) | Scrum Master | before Sprint 2 plan |
| R5 | Decide the lesson/content data model owner: S-003 owns the schema, S-004 owns progress | Enterprise Architect Lead | Sprint 2 planning |
| R6 | Plan non-story capacity explicitly (max 1 infra item per sprint) | Product Owner | Sprint 2 plan |
| R7 | Add a `v0.1.0` retro/CI correction note to the release notes if a `v0.1.1` is ever cut | Tech Lead | if needed |

## 6. One experiment for Sprint 2

**Gate-of-the-day:** each story PR must show all five CI checks green *on the PR*
before acceptance, and `main` must be re-checked green after merge. If Sprint 2
ends with `main` green and zero follow-up infra PRs, the experiment worked; if
not, we stop treating CI as an afterthought and put a DevOps slice in Sprint 3.

## 7. Impediments carried into Sprint 2

- **No lesson data model** — blocking real work on S-003/S-004 (see groom notes).
- **No Vercel secrets** — deploy job skips by design; the product has no public URL yet, so "what the stakeholder can try" is local-only.
- **Node 20 deprecation warnings** on `actions/checkout@v4` and `gitleaks/gitleaks-action@v2` — warnings only, but they will fail eventually.
- **Business guardrails still UNKNOWN** (audience, scale, budget, regions, deadline). Content depth and level coverage depend on the audience answer.
