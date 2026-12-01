# Content Brief

Owner: Product Owner. Created 2026-12-01 as the Product Owner step in
`decisions/DEC-003-content-sourcing.md`.

This is the brief a writer or a model follows, and the checklist a reviewer signs.
It exists so that "write lessons" is a task someone can be held to, not a wish.

## What content has to achieve

A learner opens a lesson at their level and meets ten words they did not know, each
with one meaning and one sentence they could plausibly say themselves. If a learner
finishes a lesson and cannot use a single word the next day, the content failed —
regardless of how the app looked.

Content is the product. A wrong example sentence teaches something false, and unlike
a layout bug it cannot be fixed with a CSS change. That is why every lesson needs a
named reviewer before it enters the seed.

## Format — one lesson

| Field | Rule |
|---|---|
| Topic | exactly one, concrete (`at the train station`, not `travel`) |
| Level | one CEFR level, A1–C2 |
| Words | exactly 10, no duplicates, no two from the same root |
| Per word | `term`, `meaning`, `example` — all three, no blanks |
| Meaning | the sense used in the example sentence, written in plain English |
| Example | one sentence, 6–12 words, uses the word naturally |
| Grammar ceiling | the example uses no structure above the lesson's level |

A1 lessons: present simple, `be`, `have`, basic past. No conditionals, no passive,
no perfect tenses. If a word cannot be shown at A1, it is not an A1 word.

## Volume

| Target | Volume | When |
|---|---|---|
| Sprint 2 (now) | 64 sample words, already seeded | done — mechanics only |
| First real batch | 30 lessons / 300 words across A1–B2 | before Sprint 3 planning |
| Per level | ≥ 6 lessons so a level is worth filtering to | by Sprint 3 review |

A level with fewer than six lessons cannot support the catalog honestly; it will look
empty next to a level that has twelve.

## Process

1. Draft into `prisma/seed/drafts/`, one file per level.
2. A reviewer who did not draft it checks every lesson against the checklist below.
3. Reviewed lessons move into `prisma/seed/lessons.json` with `source: "reviewed"`. A draft file may say `source: "draft"` while it is being reviewed; promotion rewrites it to `"reviewed"`. The database never stores `"draft"`, and the seed rejects it.
4. Provenance recorded once in this file: who drafted, who reviewed, which licence.
5. Unreviewed content never reaches `lessons.json`. The `source` field makes an
   unreviewed lesson impossible to mistake for real content at runtime.

The eight sample lessons shipped before the ten-word rule are 8 words each; the
seed validates that legacy shape explicitly until they are replaced. Reviewed
content is exactly 10 words.

### Words are identified by `key`, not by `term`

Every word carries an authored `key` (lowercase words joined by dashes, unique
within its lesson). The `key` is what keeps learner progress attached across
reseeds; `term` is display text.

So: fix a typo in `term`, `meaning` or `example` freely — the row and every
`WordProgress` mark survive. Changing a `key` is the destructive operation:
the old word is deleted and its progress goes with it. Treat a `key` change as
a deliberate content decision, never a bulk rename, and say so in the commit.

## Review checklist

- [ ] Every word is genuinely used at that level, not merely known by the author.
- [ ] No example sentence uses grammar above the level.
- [ ] Read aloud, not skimmed: no typo, wrong article, or wrong tense.
- [ ] The meaning is the sense used in the example, not a homonym.
- [ ] No dated cultural reference, brand, or proper noun that will age.
- [ ] Nothing that would embarrass a learner if shown to a class.
- [ ] Ten words, no duplicates, no two from the same root.
- [ ] Reviewer name recorded.

## Licensing

Original writing only. Commercial CEFR word lists (Oxford, Cambridge) cannot be
redistributed, and a list copied into a seed file is a launch-time legal problem, not
a review-time one. Open corpora (Wiktionary, Tatoeba) are acceptable only with
attribution recorded here.

A published word list may be used to decide **which** words to teach. It may not be
used to copy definitions or example sentences.

## Provenance log

| Batch | Drafted by | Reviewed by | Licence | Date |
|---|---|---|---|---|
| sample seed (64 words) | team | not reviewed — sample data | original | 2026-12-01 |

## Explicit non-goals

- No audio, images, or pronunciation.
- No translation to other languages; meaning stays in English.
- No grammar exercises in the seed; that is S-005's data, not this file.
- No CMS. Content is files in git, reviewed in a PR.
