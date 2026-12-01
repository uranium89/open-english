# DEC-003: Where real lesson content comes from

Status: **Proposed — needs one decision from the stakeholder**
Date: 2026-12-01
Owner: Scrum Master

## The problem

`prisma/seed/lessons.json` holds 8 lessons / 64 words across A1–B2, all prefixed
"Sample lesson:". S-004 can be built on it. Sprint 3 cannot: S-005 needs distractors
drawn from real vocabulary, and S-006 needs enough content for progress to mean
something. A language app whose second sprint ships eight placeholder lessons is a
demo, not a product.

Three facts shape the answer:

1. **Volume needed.** A usable free tier is roughly 30 lessons × 10 words ≈ 300 words
   at A1–B2. That is an afternoon of reviewed writing, or about a week if written
   from scratch by one teacher.
2. **Quality is the product.** A wrong example sentence teaches a learner something
   false. Unlike a layout bug, it cannot be fixed by a CSS change and it damages
   trust in the whole app.
3. **Licensing.** Most commercial CEFR word lists (Oxford, Cambridge) cannot be
   redistributed. Anything copied from them into a seed file is a licence problem
   that surfaces at launch, not in review.

## Options

| Option | How | Cost | Quality risk | Licence risk |
|---|---|---|---|---|
| **A. Stakeholder/teacher writes** | a person writes each lesson | 1–2 days per 30 lessons | low | low — original work |
| **B. Model-drafted, human-reviewed** | draft in bulk, one reviewer per lesson | ~2–3 hours per 30 lessons | medium — needs a real reviewer | low if original drafts |
| **C. Licensed corpus** | import a published word list | 1 day of import work | low | **high** — most are not redistributable |
| **D. Open data** | Wiktionary / Tatoeba / OpenSubtitles-derived | 2–3 days of cleanup | medium —例句 chất lượng không đều | low if attribution is kept |

## Recommendation

**B, with A as the reviewer.** Draft with a model, review every lesson against a
fixed checklist, and only reviewed lessons enter the seed. This keeps the volume
achievable and keeps a human accountable for what a learner reads. Option C is the
one to avoid: it looks cheapest and is the only one that creates legal exposure.

**Concretely:**
- One lesson = 1 topic, exactly 10 words, one example sentence per word, at the
  level's grammar ceiling (no B2 structures in an A1 sentence).
- Drafts land in `prisma/seed/drafts/`, reviewed output in `prisma/seed/lessons.json`.
  Nothing moves to `lessons.json` without a reviewer name in the commit or a review
  file next to it.
- Provenance recorded once, in `ai-team/CONTENT.md`: who wrote, who reviewed, what
  licence applies. If a corpus is ever used, its licence text goes there too.
- `source: "reviewed"` on each lesson object, so unreviewed content is impossible to
  mistake for real content at runtime.

## Review checklist (the thing that makes B safe)

- [ ] Every word is actually used at that CEFR level, not merely known by the author.
- [ ] The example sentence has no grammar above the level.
- [ ] No typo, no wrong article, no wrong tense — read aloud, not skimmed.
- [ ] The meaning is the sense in the example, not a homonym.
- [ ] No dated cultural reference, no brand, no proper noun that will age.
- [ ] No example that could embarrass a learner if shown to a class.
- [ ] Ten words, no duplicates, no two words that are the same root.
- [ ] Reviewer name recorded.

## Who does what

| Step | Owner |
|---|---|
| Pick B (or A/C/D) | stakeholder |
| Write the content brief and the checklist into `ai-team/CONTENT.md` | Product Owner |
| Produce drafts for A1–A2 | whoever owns content (open) |
| Review | a person who can judge the level — not the drafter |
| Import and seed | Tech Lead, in a `chore(seed)` change |

## What this does **not** block

S-004 can ship on the 64 sample words. The story is about the lesson mechanics
(marking, persistence, completion), not about content depth — so Sprint 2 does not
wait on this decision. Sprint 3 does.

## Cost of deciding late

Every week without a content owner is a week where the app cannot leave demo state,
and Sprint 4 planning will be aimed at content that does not exist. This is the one
open question that gets more expensive the longer it stays open.
