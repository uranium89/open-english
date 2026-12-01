# Scrum Operating Guide

How the Scrum loop actually runs in **this** repository. The loop is the team's
working agreement; this file says where each step lives, who triggers it, and what
counts as evidence. If a step has no artifact in the repo or in GitHub, it did not
happen.

```mermaid
flowchart TD
  A[Product Discovery] --> B[Product Backlog]
  B --> C[Backlog Refinement]
  C --> D[Sprint Planning]
  D --> E[Sprint + Daily Scrum]
  E --> F[Increment]
  F --> G[Sprint Review]
  G --> H[Sprint Retrospective]
  H --> B
```

## The loop, mapped to real artifacts

| # | Step | Artifact / place | Cadence | Owner | Evidence it happened |
|---|---|---|---|---|---|
| 1 | Product Discovery | `ai-team/decisions/` briefs + stakeholder answers | when a new idea or constraint appears | Product Owner | a written decision or an explicit UNKNOWN |
| 2 | Product Backlog | GitHub Issues + `ai-team/backlog/BACKLOG.md` | continuous | Product Owner | an issue with persona, benefit, testable AC |
| 3 | Backlog Refinement | issue body + `ai-team/stories/<ID>/story.md` | before each planning | Scrum Master + team | DoR met, story ≤ 8 points, split if larger |
| 4 | Sprint Planning | `ai-team/sprints/sprint-NN/plan.md` | start of sprint | team | Sprint Goal, committed stories, capacity, risks |
| 5 | Sprint | milestone "Sprint N" + `board.md` | 1–4 weeks | team | board state moved only with evidence |
| 6 | Daily Scrum | on demand in the channel | when asked, not scheduled | whoever is working | done / next / blockers read from real GitHub state |
| 7 | Increment | merged `main` + green CI | at every merge | Tech Lead | PR merged, `main` re-checked green |
| 8 | Sprint Review | `ai-team/sprints/sprint-NN/review.md` | end of sprint | Product Owner + team | what the stakeholder can try, what was not finished |
| 9 | Sprint Retrospective | `ai-team/sprints/sprint-NN/retro.md` | end of sprint, before next planning | Scrum Master | keep/stop/start + actions with owners |

Step 9 returns to step 2: retro actions become issues, not prose.

## Rhythm in force

| Event | When | Length |
|---|---|---|
| Backlog refinement | mid-sprint, before planning | 30 min |
| Sprint Planning | first day of sprint | 60 min |
| Sprint Review | last day of sprint | 30 min, demo from real state |
| Retrospective | after the Review | 30 min |

**No scheduled Daily Scrum.** The team reports on demand instead, reading real
GitHub state at the moment of asking. The daily is not a rule here: a standing
09:00 post was set up and then dropped on 2026-12-01 as unnecessary overhead for a
team this size, so the Sprint/board stay the source of truth and nothing is lost
when no one posts. The step still exists in the loop — it is simply pull, not push.
Honest cost: a story can sit still for a day without anyone noticing, which is why
the board rule below matters.

Board rule that replaces the daily: **a committed story that has not moved in two
working days is an impediment and gets named in the channel**, not left to be
discovered at review.

Sprint 2 runs 2026-12-01 → 2026-12-07 as a **one-week** sprint. That is inside the
1–4 week rule and becomes the baseline to adjust against, not a permanent choice.

## Definition of Ready

A story may enter a sprint only with:
- persona and benefit ("as a … I want … so that …")
- testable Given/When/Then acceptance criteria
- explicit non-goals
- an estimate of 1–8 (split anything larger)
- technical notes naming its data model
- no open question that would cause rework mid-sprint

Full DoD: `PROCESS.md` and each sprint's `plan.md`.

## The gate that keeps being the lesson

Three times now a gate was green while the thing was not:

| Time | Green said | Reality |
|---|---|---|
| Sprint 1 review | gates pass | `main` was red on audit, semgrep, deploy |
| Sprint 1 risk acceptance | "advisories are dev-only" | `prisma` is `devOptional`, so it was audited |
| S-003 PR #9 | accessibility pass | axe had `color-contrast` disabled; the chip failed 4.5:1 |

Rule: **evidence must name what ran.** "Tests pass" without the count, "a11y clean"
without the rule set, or "CI green" on a branch whose merge you have not re-checked
is not evidence. Every sprint DoD line should be checkable by a command someone else
can run.

## Where the project is now (2026-12-01)

| Step | State |
|---|---|
| Discovery | **Thin** — business guardrails still UNKNOWN, no stakeholder interview |
| Product Backlog | Working — 4 open issues, 2 done |
| Refinement | Done for S-004…S-006; **estimates missing** |
| Sprint Planning | Done for Sprint 2 (`8e383f2`), goal set, 2 stories committed |
| Sprint | **Active** — S-003 done, S-004 next |
| Daily Scrum | **Not scheduled** — pull on demand; no standing post |
| Increment | S-003 merged, `main` green |
| Sprint Review | Not yet — 2026-12-07 |
| Retrospective | Sprint 1 retro published late; Sprint 2 due 2026-12-07 |

## Open gaps, in the order they will bite

1. **No release mechanism.** Channel rules say semantic-release only; there is no
   `.releaserc` and no release workflow, and `PROCESS.md` still says manual tags.
   Nothing can be released until the stakeholder picks one.
2. **No estimates, therefore no velocity.** The capacity rule cannot work without
   `sp:1–8` on the issues.
3. **Discovery is the weakest link.** Everything downstream is now well-formed, but
   it is well-formed against UNKNOWN guardrails — audience, scale, budget, regions.
   Refining a backlog faster does not fix a backlog aimed at the wrong user.
4. **Review has nothing public to demo.** No deploy secrets, so the sprint review is
   local plus screenshots.
