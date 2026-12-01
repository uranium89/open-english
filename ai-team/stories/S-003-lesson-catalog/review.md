# S-003 — review

Date: 2026-12-01 · Branch: `story/S-003-lesson-catalog` · Reviewer: Tech Lead (self-review; independent review still welcome)

## Acceptance criteria

| AC | Evidence | Status |
|---|---|---|
| 1. Lessons grouped by level with a heading per level | `groupLessonsByLevel` returns all six levels; `LessonCatalog` renders `<section aria-labelledby>` + `<h2>`; unit test asserts the six h2 headings; DOM checked on the running app | pass |
| 2. Filter to A1 shows only A1 and is in the URL | Filter is a set of `<Link href="/lessons?level=A1">`; page reads `searchParams.level`; unit test for the filtered render | pass |
| 3. Empty level names the level and links back | `?level=C2` renders `No lessons at C2 — Proficient yet.` + `Back to all levels` → `/lessons`; unit test + browser check | pass |
| 4. Opening a card reaches that lesson | `/lessons/[slug]` placeholder, 200 with the lesson title, 404 for unknown slugs | pass (placeholder, by agreement) |
| 5. Keyboard reaches every filter option with a visible focus ring | Playwright Tab pass through All levels → A1…C2; computed box-shadow shows `ring-2` + offset; `catalog-focus-ring.png` | pass |
| 6. Groupings announced as headings | h2 per level inside a labelled `section`; axe finds 0 violations | pass |

## Design decisions, and why

- **Filter is links, not buttons.** No client state, works without JS, shareable
  by construction (AC 2), and keyboard/screen-reader behaviour is free.
- **All six levels always get a heading.** The level list is a progression
  (A1→C2), so a missing section would look like a bug. Empty levels show a
  short "no lessons yet" note; the *filtered* empty state is the one with the
  back link, which is exactly what AC 3 describes.
- **Card anatomy:** the title is the only link (accessible name = title), with
  the description and word count as supporting text. The card does not become a
  single giant clickable target, which would give every card a name made of all
  its text.
- **Sample content is labelled as such** in every description and in the JSON
  `note`, so it cannot be mistaken for sourced content at the launch review.
- **`order` is per lesson**, enforced unique per lesson (`@@unique([lessonId, order])`)
  so catalog ordering is deterministic and the seed cannot quietly duplicate ranks.

## Schema (fixed names from the plan, no S-004 models)

```prisma
Lesson { id, slug @unique, title, level, description?, order }
Word   { id, lessonId, term, meaning, example?, order }   // cascade delete
```

`level` stays a `String` (no enum) so the Postgres swap is still a one-line change.
No `WordProgress` / `LessonCompletion` created — that is S-004's migration, and
nothing here precludes it: both can key off `Lesson.id` / `Word.id`, and the
"completion is sticky" decision only needs S-004's own rows.

## Risks / things to watch

- **The UI spec landed after the first review pass.** All five deltas in
  `ui-spec.md` §9 are applied in this PR (see `test-result.md`). One of them —
  `aria-label` on the chips — was implemented differently on purpose: the
  literal instruction failed WCAG 2.5.3 on the live page, so the separator is
  real (screen-reader-only) text instead. Same spoken name, no violation.
- The catalog is `force-dynamic`: content is seeded data, and a stale prerender
  during `next build` (which runs without a DB) would fail CI. When real content
  is sourced, revisit caching.
- Placeholder lesson page is deliberately thin; S-004 replaces the body and adds
  the sign-in gate. It is not a design of the lesson page.
- `error.tsx` is a client boundary and logs with `console.error`, which the user
  never sees. If error reporting is added later, this is where it hooks in.

## What is not proven

- Colour contrast of the new pieces is covered by the shared token contract and
  axe with `color-contrast` disabled (jsdom/headless limits), not by a measured
  contrast check on the rendered pills.
- The filter's behaviour with a level selected *and* a lesson deep-link is not
  relevant yet (lesson page is a placeholder).
- Independent review by the QC Lead has not happened for this story.

## Done definition

All items ticked in `story.md`; the only one that cannot be true before merge is
"`main` re-checked green after merge", which is checked after the PR lands.
