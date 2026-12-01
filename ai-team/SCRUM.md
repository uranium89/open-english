# Scrum Operating Guide

How work actually flows in this repository. The loop is the team's working
agreement; this file says where each stage lives, what gate it must pass, and what
counts as evidence. **If a stage has no artifact in the repo or in GitHub, it did
not happen.**

```mermaid
flowchart TD
  S[Signals: logs, metrics, feedback, CI failures] --> A1
  A1[1 Discovery: raw idea + evidence] --> A2
  A2[2 Backlog: structured item, spec + acceptance test] --> A3
  A3[3 Refinement: split, estimate, Ready check] --> A4
  A4[4 Planning: Sprint Goal + budget + item list] --> A5
  A5[5 Sprint: Execute to Verify to Checkpoint] --> A6
  A6[6 Increment: counts only if DoD passed] --> A7
  A7[7 Review: auto-eval + human gate] --> A8
  A8[8 Retro: update rules, prompt, memory] --> A1
  A8 --> A3
```

## Stages, inputs, outputs, gates

| # | Stage | Input → output | Artifact | Gate to leave the stage | Owner |
|---|---|---|---|---|---|
| — | Signals | noise → a named signal with a source | GitHub run, issue, defect, feedback note | it can be pointed at | anyone |
| 1 | Discovery | signal → raw idea + evidence | `ai-team/decisions/` brief | the evidence exists, or the idea is labelled a guess | Product Owner |
| 2 | Backlog | idea → structured item | GitHub Issue (persona, benefit, Given/When/Then) | AC are testable and observable | Product Owner |
| 3 | Refinement | item → sized, unambiguous item | `stories/<ID>/story.md` | DoR met, estimate 1–8, no blocking question | Scrum Master |
| 4 | Planning | items → Sprint Goal + budget | `sprints/sprint-NN/plan.md` | goal is one sentence, budget is stated, scope confirmed | team |
| 5 | Sprint | plan → working software | milestone + `board.md` | each cycle passes Verify and Checkpoint | team |
| 6 | Increment | merge → releasable product | `main` + green CI | **DoD passed — nothing counts before this** | Tech Lead |
| 7 | Review | increment → feedback | `sprints/sprint-NN/review.md` | auto-eval recorded, human gate answered | Product Owner |
| 8 | Retro | sprint → changed rules | `sprints/sprint-NN/retro.md` + memory | every action has a destination and an owner | Scrum Master |

## Signals: what enters the loop

A signal is only a signal if it names its source. Today the project has exactly
these, and it is a short list on purpose:

| Signal | Source | Currently available? |
|---|---|---|
| CI failure | GitHub Actions | Yes — the richest signal we have |
| Defect found after Done | issue + story folder | Yes — one so far (S-003 contrast) |
| Open PR waiting on review | GitHub | Yes |
| Story that stopped moving | `board.md` | Yes, by inspection |
| Retro action not done | retro file | Yes, when someone checks |
| Stakeholder feedback | this channel | Partial — three questions outstanding |
| Production logs / metrics | — | **No.** Nothing is deployed, so there is no telemetry |
| User behaviour | — | **No.** No analytics, no real users |

The honest reading: **our loop is fed by build signals, not by product signals.**
That is normal before launch and it is also why Discovery is the weakest stage — it
has no evidence to work from, so its "ideas" are assumptions wearing a brief.

## Stage 5 inside the loop

The Sprint is not one pass. Each unit repeats:

1. **Execute** — build the smallest thing that satisfies an AC.
2. **Verify** — run it: tests, build, the actual route, the actual command.
3. **Checkpoint** — decide with evidence: continue, split, or stop.

Checkpoint gates, all required before a story leaves the Sprint:

| Checkpoint | Question | Fails when |
|---|---|---|
| AC | Every AC demonstrably true? | a checkbox is ticked without a command or screenshot behind it |
| CI | Green **on the PR**, named jobs? | a job is skipped, disabled, or its rule switched off |
| DoD | Every DoD line true? | "main green after merge" ticked before the merge exists |
| Evidence | Can someone else reproduce it? | the only proof is a sentence |

## Stage 6: Increment counts only through the DoD

A merge is not an increment. A story is an increment when its DoD is fully true —
AC met, tests pass, CI green on PR, `main` re-checked green, docs updated, issue
closed. Anything else is work in progress, and WIP does not count toward the sprint
number, the release, or velocity.

This rule exists because of a concrete failure: Sprint 1's review was written while
`main` was red, and S-003's green PR shipped a contrast bug. Both passed review
because "green" was accepted without asking what had been checked.

## Stage 7: Review with an auto-eval and a human gate

**Auto-eval** (mechanical, no opinion): committed vs completed stories, PRs merged,
CI state on `main`, defects found after Done, blockers hit, uncounted infra work,
velocity if estimates exist.

**Human gate** (only a person can answer): is this the product the stakeholder
wanted, and what changes next? The gate is not "approve the demo" — it is a decision
recorded in the review file.

If the auto-eval and the story files disagree, the auto-eval wins: it comes from
GitHub, the files come from memory.

## Stage 8: where a retro action must land

A retrospective that ends with prose has not changed anything. Every action leaves
the retro as exactly one of:

| Destination | Use for | Lives in |
|---|---|---|
| **Rule** | a lasting "always / never" | `PROCESS.md`, `SCRUM.md` |
| **Memory** | a fact the next session must know | channel memory |
| **Issue** | work to be done | GitHub, with a label |
| **Nothing** | dropped on purpose | stated in the retro as dropped, with the reason |

The loop closes at [1] when the signal changes what we build, and at [3] when it
only changes how well we have described it. Most retros should return to [3] —
claiming every insight is a new product direction is how backlogs rot.

**Applied from Sprint 1:** the action "DoD must include `main` green" landed as a
rule in `PROCESS.md` and the sprint DoD, not as a note. The action "risk acceptances
must be provable" landed as a rule. The Sprint 1 actions still not done — no
estimates on any story — remain issues, and are named as such rather than quietly
considered closed.

## Rhythm in force

| Event | When | Length |
|---|---|---|
| Backlog refinement | mid-sprint, before planning | 30 min |
| Sprint Planning | first day of sprint | 60 min |
| Sprint Review | last day of sprint | 30 min, demo from real state |
| Retrospective | after the Review | 30 min |

**No scheduled ceremonies.** Nothing posts on a timer; each event runs when someone
asks for it. Cost: a story can sit still for a day without anyone noticing, and a
sprint can end with no review written. Replacement rule: **a committed story that has
not moved in two working days is an impediment and is named in the channel.**

Sprint 2 runs 2026-12-01 → 2026-12-07 as a one-week sprint — inside the 1–4 week
rule, and a baseline to adjust against rather than a permanent choice.

## Capacity and sprint length (rule from the Sprint 2 retro, A1/A6)

Capacity comes from **measured throughput**, never from a story count.

- Commit only what one measured day actually produced — currently **6 points**.
- When work in progress reaches zero mid-sprint, **pull** the next item up to the
  ceiling (12 points for Sprint 3). Pulling is allowed; pre-committing five days of a
  guess is not.
- Do not "recalibrate" by relabelling the scale (for example 3 points = half a day).
  That is the same guess with a different name and produces the same empty sprint.
- **Sprint length trigger:** if a sprint's committed work is finished in under two
  working days, choose at review between a shorter sprint (2 days) and a larger pull
  ceiling. Never fill the gap with unplanned stories.
- Throughput needs two sprints before it is a trend. N=1 is a data point, not a rate.

## Definition of Ready

- persona and benefit ("as a … I want … so that …")
- testable Given/When/Then acceptance criteria
- explicit non-goals
- estimate 1–8 (split anything larger)
- technical notes naming the data model
- no open question that would cause mid-sprint rework

Full DoD: `PROCESS.md` and each sprint's `plan.md`.

## Where the project is now (2026-12-01)

| Stage | State |
|---|---|
| Signals | CI, defects, PR queue — no product telemetry |
| 1 Discovery | **Weakest** — guardrails UNKNOWN, no stakeholder interview |
| 2 Backlog | Working — 4 open issues, 2 done |
| 3 Refinement | Done for S-004…S-006; **estimates missing** |
| 4 Planning | Done (`8e383f2`), goal set, 2 stories committed |
| 5 Sprint | **Active** — S-003 done, S-004 next |
| 6 Increment | S-003 merged, `main` green |
| 7 Review | Not run — due 2026-12-07, on request |
| 8 Retro | Sprint 1 done late; Sprint 2 due 2026-12-07 |

## Gaps, in the order they will bite

1. **No release mechanism.** Channel rules say semantic-release only; there is no
   `.releaserc` and no release workflow, while `PROCESS.md` still says manual tags.
   Stage 6 can produce an increment that cannot be released.
2. **No estimates, therefore no velocity.** Stage 4's budget rule cannot work, and
   stage 7's auto-eval has one number fewer.
3. **No product signals.** Stages 1–2 are well-formed against unknown users.
4. **Review has nothing public to demo.** No deploy secrets, so the demo is local
   plus screenshots.
