# S-003 — Browse lesson catalog: UI specification

Status: final for Sprint 2. Author: Designer Lead. Target: issue #3, route `/lessons`.
Scope: documentation only. No code in this story beyond what the Tech Lead already owns.

This spec is written against `ai-team/DESIGN.md` (S-001 tokens) and the primitives that
already exist: `Card` (`src/components/ui/card.tsx`) and `Button`
(`src/components/ui/button.tsx`). **No new primitive is required.** Where the page needs
a shape that does not exist, it is built from tokens and `div`s, and that is called out.

Because PR #9 already contains a working catalog, section 9 lists exactly where the
implemented page differs from this spec. Read that section first if you are only
reconciling.

---

## 1. The one design idea

The catalog is a **curriculum ladder, not a list**. A1 → C2 is shown in full, always,
even when a level is empty, because the emptiness is information: it tells the learner
"this is the whole ladder, and we have not written that rung yet." That is why empty
levels get a real heading and a calm panel instead of being hidden.

Everything else follows from that: levels are the primary grouping, the filter is a
shortcut into the ladder, and a card carries only what helps a learner choose a lesson.

---

## 2. Page layout (top to bottom)

| # | Element | Notes |
|---|---|---|
| 1 | Page header: `h1` "Lesson catalog" + one-line intro | Intro stays one sentence, max 2 lines at desktop width |
| 2 | Level filter (nav) | Section 4 |
| 3 | Result summary line | Section 5 |
| 4 | Level sections, one per level, in A1→C2 order | Section 3; each is `<section aria-labelledby>` |
| 5 | (implicit) page footer from `AppShell` | not S-003's concern |

Container: existing app container, vertical padding 40px mobile / 56px desktop
(`py-10 md:py-14`). Header block max width 42rem so the intro does not run long.

Nothing sits between the filter and the first section except the summary line. Do not
add a hero, illustration, or breadcrumb.

---

## 3. Level sections and the lesson card

### 3.1 Section heading

- Element: `h2`, one per level, always rendered — **including levels with zero lessons**.
- Text: `A1 — Beginner` … `C2 — Proficient` (section 6).
- Type: 24px / 1.2, semibold (`text-2xl font-semibold`). Space above 40px, below 16px.
- Wrap each section in `<section aria-labelledby="level-A1">` with the `h2` carrying that
  `id`. This is what satisfies AC 6 — the grouping must be a real heading, never a styled
  `div` or a `p`.
- Section order is fixed A1, A2, B1, B2, C1, C2. Never sort by lesson count, never hide
  an empty level, never move a seeded level to the top.

### 3.2 Lesson grid

- Mobile (< 640px): **one column**, gap 16px.
- ≥ 640px (`sm`): two columns, gap 16px.
- ≥ 1024px (`lg`): three columns, gap 16px.
- Cards stretch to equal height within a row (`h-full` on the card, `li` in a grid).

No horizontal scrolling, no carousel, no "show more". A level with 2 seeded lessons
therefore shows 2 cards and empty grid cells — that is correct and expected.

### 3.3 Lesson card anatomy

Use the existing `Card` / `CardHeader` / `CardDescription` / `CardContent`. Inside the
card, in this order:

| Slot | Content | Type / colour | Required |
|---|---|---|---|
| 1. Title | Lesson title, is the link to `/lessons/{slug}` | 18px / 1.4, semibold, `foreground` | yes |
| 2. Description | One sentence from `lesson.description` | 14px, `muted-foreground`, **clamped to 2 lines** | no |
| 3. Word count | `8 words` / `1 word` (singular handled) | 14px, `muted-foreground` | yes |
| 4. Level code | **Not on the card.** See below. | — | — |

Decisions the Tech Lead must not re-derive:

- **The level code does not appear on the card.** The card is always rendered under a
  level `h2`, so a per-card `A1` badge repeats the heading 2–3 times per screen and
  competes with the title. The heading carries the level. Revisit only if a mixed-level
  view (search, "continue learning") is introduced — that view needs a badge, this one
  does not.
- **The title is the only link, the card is not.** Wrapping the whole card in an anchor
  makes the accessible name the entire card text and gives one huge target that swallows
  text selection. Title-as-link gives a clean accessible name and a predictable tab stop.
- **Title link is underlined on hover/focus, not at rest**, and the card shows
  `ring-2 ring-ring` on `focus-within` so keyboard users see which card they are in.
- **Description clamps to 2 lines** so rows align; this uses the standard `line-clamp-2`
  utility, not a new component. If a description is missing, the title moves up and the
  card gets shorter — do not insert "No description" filler.
- Card hover: shadow only (`hover:shadow-md`), no lift/translate, no colour change on the
  surface. Hover is a desktop nicety, never the only affordance.
- No image, no progress, no "start" button on the card. S-004 owns progress.

---

## 4. The level filter

### 4.1 Shape

A single horizontal row of 7 options inside `<nav aria-label="Filter lessons by level">`:

`All levels` · `A1` · `A2` · `B1` · `B2` · `C1` · `C2`

- Each option is a **link**, not a button — the filter is a URL, so links give free
  open-in-new-tab, bookmarking, and back-button behaviour. Do not make this a client
  component or a `tablist`.
- Chip: min-height 44px (touch target), 12px horizontal padding, 6px vertical, radius
  `md` (0.5rem), 1px `--border`.
- Level chips are **stacked, two lines**: the code at 14px medium, the friendly label
  beneath at 12px regular. `All levels` is a single line, vertically centred.
- Row wraps (`flex-wrap`, gap 8px). At 375px this becomes two rows: `All levels A1 A2 A3`
  then `B1 B2 C1 C2` approx — wrapping is the mobile behaviour, no scroll strip, no
  dropdown.

### 4.2 Labels

- Heading text and any prose use the full form: `A1 — Beginner` (em dash, spaces either
  side), per the kickoff decision.
- The **chip shows the code and label stacked, not the em-dash string**, because the
  em dash string wrapped inside a 44px chip is unreadable at 375px. The chip's accessible
  name must still be the full form: give each level link `aria-label="A1 — Beginner"`.
  This keeps the visible design compact and the spoken form consistent with the headings.

### 4.3 Selected state

- Selected chip: `bg-primary`, `text-primary-foreground`, `border-primary`. Label line on
  the selected chip uses `text-primary-foreground/80` (still ≥ 4.5:1 on the accent).
- Unselected: `bg-background`, `border-input`, `text-foreground`, hover `bg-muted`.
- Mark the selection for assistive tech with `aria-current="page"` on the selected link.
  Do not also use `aria-pressed` — it is a link, and `aria-current` is the correct signal
  for "you are here".
- `All levels` is selected when no `level` param is present.

### 4.4 URL contract

| User action | URL | Rendered |
|---|---|---|
| First visit / "All levels" | `/lessons` | all six sections, seeded ones populated |
| Click A1 | `/lessons?level=A1` | only the A1 section |
| Click C1 (empty) | `/lessons?level=C1` | only C1 heading + empty panel |
| `?level=a1` (lowercase) | normalised to A1 | same as `?level=A1` |
| `?level=Z9`, `?level=`, `?level` | ignored | treated as all levels, **no error, no 404** |
| `?level=A1&level=B1` (repeated) | first value wins | the A1 section |

Rules: unknown values never error; the page must not 400 on a hand-edited URL. Filtering
happens by showing one section, not by building a separate page, so the heading and the
empty panel stay identical between modes.

### 4.5 "Back to all levels"

Two occurrences, both required, both plain links to `/lessons` (never `router.back()`,
which can leave the catalog entirely):

1. The `All levels` chip — the persistent way back, always visible in both modes.
2. Inside the empty panel when a filtered level has no lessons (section 5.3) — because
   that is the moment a learner is stuck and looking for the exit.

Do not add a third "clear filter" link near the summary line; the chip is directly above
it and a second control reads as two different actions.

---

## 5. Summary line and empty states

### 5.1 Summary line

Sits 24px below the filter, 14px, `muted-foreground`, `aria-live="polite"`:

- All levels: `8 lessons, 64 words across all levels.`
- One level, populated: `2 lessons, 16 words at this level.`
- Singular: `1 lesson, 8 words at this level.`
- One level, empty: `No lessons at A1 — Beginner.` (see 5.3 for the panel copy)

Two things the Tech Lead should know rather than discover:

- `aria-live` on a **server-rendered** navigation does little on its own: the page is
  replaced, so the region is re-created and does not announce. Keep it (it costs nothing
  and becomes correct if the filter ever becomes client-side), but do not claim it as the
  AC 5 evidence. Orientation on load comes from the `h1` and `document.title`.
- The count must be computed from the **visible** lessons, so it changes with the filter.
  It is not a static "64 words" badge.

### 5.2 Empty catalog (no seed at all — a failure mode, not the normal case)

If grouping yields zero lessons across all six levels, do not render six "no lessons"
panels in a row. Render the page header, filter, and **one** panel:

> **The catalog is empty.**
> No lessons have been published yet. If you are running this locally, seed the
> database with `npm run db:seed`.

That is developer-facing on purpose; the public case for an empty level is 5.3. This
state is a data problem, so it is allowed to look different.

### 5.3 Empty level — the normal case for C1 and C2

This is a **normal state, not an error**: no warning colour, no error icon, no retry
button, no "problem" wording. C1 and C2 will show this on every visit until content is
written, so it has to read as calm and deliberate.

Rendered under the level's `h2`, in place of the grid:

- Container: dashed 1px `--border`, `bg-muted/40`, radius `xl` (1rem), padding 24px,
  max width 42rem on desktop. Full width on mobile.
- No illustration and no icon: an asset adds weight for a state that is expected, and
  there is no icon set installed.

Copy, locked:

> **A1 — Beginner has no lessons yet.**
> We are still writing this level. Every other level is available now.
> [Back to all levels]

Exact strings:

| Slot | String |
|---|---|
| Heading line (16px, medium, `foreground`) | `{code} — {label} has no lessons yet.` e.g. `C2 — Proficient has no lessons yet.` |
| Body (14px, `muted-foreground`) | `We are still writing this level. Every other level is available now.` |
| Link (14px, medium, `primary`, underlined, underline-offset 4) | `Back to all levels` |

Notes:

- The heading line **must name the level** using the full `code — label` form. That is
  AC 3, and it is the only place on a filtered empty page that states which level the
  learner is looking at if they arrived by a shared link.
- Avoid "Sorry" and avoid "You have no lessons" — the learner did nothing wrong and
  nothing is theirs.
- If the level genuinely has lessons but they failed to load, this is **not** the state to
  show; see section 7. A query failure must never render as an empty level, or the data
  problem gets reported as "the catalog is empty" and nobody investigates.
- The panel is inside the `<section>`, so a screen reader user hears the level heading and
  then the panel content as one group.

---

## 6. Level labels (single source of truth)

| Code | Label | Rendered |
|---|---|---|
| A1 | Beginner | `A1 — Beginner` |
| A2 | Elementary | `A2 — Elementary` |
| B1 | Intermediate | `B1 — Intermediate` |
| B2 | Upper intermediate | `B2 — Upper intermediate` |
| C1 | Advanced | `C1 — Advanced` |
| C2 | Proficient | `C2 — Proficient` |

- Em dash U+2014 with a space either side. Not a hyphen, not an en dash.
- These six strings live in one module and are used by the headings, the empty panel, the
  chip `aria-label`s, and the summary line. No second copy of the labels anywhere, and no
  label text hard-coded in JSX.
- Chip label line is title case as written above; do not sentence-case it differently from
  the heading.

---

## 7. Loading and error states

The ACs do not cover these; both are in scope for the page because `/lessons` reads the
database on every request.

### 7.1 Loading

The page is server-rendered and dynamic. Two options, pick one and say which:

- **Preferred:** a route-level `loading.tsx` that mirrors the final layout so nothing
  jumps — header block as 2 grey bars, filter as 7 grey chips, then 4 card-shaped blocks
  in the same grid. Use the `Skeleton` primitive listed in DESIGN.md; if it is not
  installed, a `div` with `bg-muted animate-pulse rounded-md` is acceptable and is not a
  new component.
- **Acceptable:** no `loading.tsx`, if the query is a single indexed `findMany` and the
  page renders in well under ~300ms locally. In that case say so in `review.md` rather
  than leaving the state undefined.

Either way: the skeleton must use the same grid and the same chip heights as the real
content, so the first paint does not reflow. No spinner, no full-page overlay.

### 7.2 Error

Needs `error.tsx` for the route segment:

- Message: **"The catalog could not load."**
- Body: "This is usually temporary. Try again, or come back in a moment."
- Action: a `Button` (`variant="default"` or `"outline"`) labelled **"Try again"** wired to
  the error boundary `reset()`.
- Uses `--destructive` only for the small heading accent if at all; the block itself is a
  bordered panel like the empty state, not a red alarm. It must be visually distinct from
  the empty-level panel so the two are never confused: solid border, no dashed border, and
  the retry button is the difference in shape.
- Log the error server-side; do not print the message or stack to the user.
- The filter must not render as if it worked — on error, the filter is meaningless, so the
  error panel replaces the sections and the summary line.

---

## 8. Accessibility specification

Implementable as written; each item is checkable in a Tab pass and in the DOM.

### 8.1 Heading hierarchy

```
h1  Lesson catalog
  h2  A1 — Beginner        (section aria-labelledby="level-A1")
    h3  <lesson title>     (one per card, wrapping the title link)
  h2  A2 — Elementary
  h2  C1 — Advanced        (heading still present when empty)
```

- Exactly one `h1` on the page.
- Every level section is a `section` with `aria-labelledby` pointing at its `h2`. Do not
  put `aria-label` on the section as well — one name, from the heading.
- The filter is **not** a heading and not a landmark heading source: `<nav aria-label="Filter lessons by level">`. Never give the filter an `h2`, and never give a card `h4` or `h2`.
- Inside a card, the title is `h3` wrapping the link. Do not style a `p` to look like a
  heading.
- Landing on a level: because the catalog is one page, `h2`s already give screen readers
  a section list (NVDA `H`, VoiceOver rotor). No extra "jump to level" links required.

### 8.2 Focus visibility

- Global `:focus-visible` already applies `ring-2 ring-ring ring-offset-2
  ring-offset-background`. Every filter option inherits it; do not remove it with
  `focus:outline-none` without adding the ring back.
- On the **selected** chip (primary background), `ring-offset-background` keeps the ring
  separated from the filled chip. Verify the ring is visible on the selected chip
  specifically — a common regression is a ring the same colour as the fill.
- Card title link shows its own focus ring; additionally the card shows
  `focus-within:ring-2 ring-ring` so the whole card reads as the focused unit.
- Minimum contrast: focus ring ≥ 3:1 against both the chip fill and the page background.

### 8.3 Keyboard order and behaviour

Tab order, top to bottom, left to right — nothing else is tabbable in the filter:

```
skip link → header nav (AppShell) → All levels → A1 → A2 → B1 → B2 → C1 → C2
          → [Back to all levels, only when the empty panel is shown]
          → lesson title links in document order
```

- One tab stop per filter option. **No roving tabindex, no arrow-key handling, no
  `role="tablist"`.** It is a list of links; arrow keys are for tabs and radio groups, and
  adding them here would make the control behave unlike every other link on the site.
- `Enter` activates (native anchor). `Space` is not expected to activate a link and must
  not be faked.
- After activating a filter, a full navigation occurs: focus returns to the top of the
  document and scroll resets to 0. This is acceptable and expected for a server-rendered
  filter; do not add scroll restoration.
- The empty panel's `Back to all levels` link sits **after** the filter in DOM order, so it
  comes after the chips in the tab sequence — which matches where it appears visually.
- Touch targets: every chip is at least 44×44px including `All levels`; the `Back to all
  levels` link gets vertical padding to reach 44px.

### 8.4 Colour and text

- Selected chip is not the only signal: `aria-current` plus position in a labelled nav
  carry the state for non-visual users. Do not rely on colour alone for anything.
- Body text ≥ 4.5:1 on `--background`; `--muted-foreground` on `--background` is
  ~5.3:1 — fine for the meta line and descriptions at 14px.
- No fixed heights on text containers; all copy must survive 200% zoom and a 320px
  viewport without clipping.

---

## 9. Deltas from PR #9 (already implemented)

Reconcile these five, then the spec and the page agree. Everything else in PR #9 matches.

| # | Where | Implemented | Spec says | Verdict |
|---|---|---|---|---|
| 1 | `level-filter.tsx` | chips show code + label stacked, accessible name is "A1 Beginner" | stacked visual is right; add `aria-label="A1 — Beginner"` so the spoken name matches the headings | **fix** — one attribute per chip |
| 2 | `lesson-catalog.tsx` empty panel | `No lessons at {label} yet.` + `We are still writing content for this level. Everything else is available now.` | `{code} — {label} has no lessons yet.` + `We are still writing this level. Every other level is available now.` | **fix** — copy only, no layout change |
| 3 | `lesson-catalog.tsx` summary | `No lessons to show.` when filtered-empty | `No lessons at A1 — Beginner.` so the line names the level instead of duplicating a vague statement | **fix** — one ternary |
| 4 | `lesson-card.tsx` | word count as plain `8 words`; description unclamped | description `line-clamp-2`; word count unchanged | **fix** — one class, keeps rows aligned |
| 5 | route segment | no `loading.tsx`, no `error.tsx` | section 7 | **add** — or record the deliberate choice in `review.md` |

Card anatomy, level-code placement, grid behaviour, heading hierarchy, filter order,
`aria-current`, focus ring and URL rules all match and need no change.

---

## 10. What this spec deliberately does not do

- **No new component.** The only shapes here are `Card`, `Button`, links and bordered
  panels made of tokens. A `LevelBadge` was considered and rejected (section 3.3: the
  heading already carries the level). A `FilterChips` component was considered and
  rejected: it would wrap seven links and one `cn()` call, and S-004 does not reuse it.
- No search, tags, sorting, recommendations, or "continue learning" — all explicit
  non-goals.
- No dark-mode-specific work beyond what the tokens already do.
- No illustrations or icons; none are installed, and none are needed for a state that is
  the normal case.
- No progress, completion, or "start" affordance on cards — that is S-004, and putting a
  dead button on a catalog card is worse than no button.
