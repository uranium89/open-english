# Sprint 3: Release, real content, practice

**Status:** Open 2026-12-02 → **2026-12-08** (5 working days).
Target release: **v0.2.0** — which Sprint 2 earned but could not cut.
Owner of the plan: Scrum Master. Product decisions: Product Owner.

## Sprint goal

**A released app with real lesson content and a practice exercise.**

Stated as one sentence because it has to be falsifiable: if 2026-12-08 arrives with
practice merged but no release tag, the goal is **not** met — that is exactly the
failure Sprint 2 recorded and the new sprint DoD forbids.

## Capacity — first sprint planned under the throughput rule (retro A1)

| Rule | Value |
|---|---|
| Floor (committed) | **6 points** — the only measured throughput, N=1 |
| Ceiling (pull) | **12 points** |
| Method | commit the floor, pull the next item when WIP hits 0 |

Committed and pulled this sprint:

| Item | Points | State |
|---|---|---|
| #16 / #15 release pipeline | — (infra, unpointed) | PR green, awaiting merge |
| S-007 (#14) real lesson content | 5 | review returned **conditional**, 2 fixes |
| S-005 (#6) practice exercise | 3 | **already in flight** — schema, migration, `src/lib/practice/questions.ts` |
| **Total in play** | **8** | within the 12 ceiling, above the 6 floor |

S-005 started before this plan was written. Recording it as pulled-in rather than
pretending it was pre-committed: that is what happened, and a plan that hides it
would mis-state capacity for the next sprint.

**A6 trigger (from the Sprint 2 retro):** if this sprint also empties in under two
working days, do **not** add a story — cut the next sprint to 2 days. One more data
point at 8 points in two days makes the sprint length the problem, not the estimate.

## Order of work

1. **Release first** (#16). It is green and MERGEABLE, it needs one merge, and it is
   the only item that converts two sprints of work into something shipped. Everything
   else is an improvement to an app nobody can point at yet.
2. **Content fixes M1/M2**, then re-check, then promote to `lessons.json`. Content is
   the gate for Sprint 4, not for this sprint's demo.
3. **S-005 practice** to completion, including the `PracticeAttempt` it already records.
4. **S-006 out.** Progress/streak reads what S-004 and S-005 write, and its streak
   definition still has no named tests. It is Sprint 4.

## What the stakeholder can try at review

- A **real release**: a `v0.2.0` tag and GitHub Release that exists, not a green job.
- The catalog on reviewed content rather than 64 words labelled "Sample lesson:".
- A lesson with practice: answer, immediate feedback, score, and the attempt recorded.

## Sprint Definition of Done

- Every story meets the story DoD in `PROCESS.md` (evidence names what ran; `main`
  re-checked green after merge).
- **A release tag exists and is verified** (`gh release view v0.2.0`), or the review
  records in one line why not and who unblocks it.
- Content shipped in `lessons.json` has been reviewed by someone who did not write it.
- Review and retro written; velocity recorded; retro actions routed to rule / memory / issue.

## Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Release never actually executed | Still no tag after two sprints | #16 is first in the order; verify the tag, not the job |
| Content review loop stalls | App keeps sample content | Review returned conditional, not rejected — 2 fixes, resubmit |
| Content quality cannot be verified by agents | Level accuracy is a teacher's judgement | Record it as unverified rather than overclaim; flag the gap in the review |
| 8 points in play on N=1 throughput | Over-commitment looks like progress | Ceiling is 12; if WIP stalls, drop S-005, not the release |
| Two feature streams plus infra in one week | Everything half-done | Release and content first; practice is third by design |

## Decisions delegated to the Product Owner

The stakeholder asked the PO to help decide, so these are the PO's calls, not the
Scrum Master's:

1. Sprint length: 5 days (PO's lean, applied here) or cut to 2 — A6 will force it if
   this sprint empties early.
2. Whether unreviewed-but-clean content may ship if the reviewer is unavailable — my
   recommendation: no, the rule "a person who did not write it" is the whole point.
3. Vercel: add secrets or confirm skip-until-launch. Release and deploy are separate
   paths; this does not block v0.2.0.
