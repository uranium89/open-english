# S-003 — test result

Date: 2026-12-01 · Branch: `story/S-003-lesson-catalog` · Owner: Tech Lead

All commands run on the story branch, locally, against `prisma/dev.db` seeded with
`npm run db:seed`.

## Automated gates (same commands CI runs)

| Command | Result |
|---|---|
| `npm run lint` (eslint + `tsc --noEmit`) | pass, no output |
| `npm run test` (vitest) | **71 passed** (12 files) — 26 new for this story |
| `npm run build` (Next 16, Turbopack) | pass; `/lessons` and `/lessons/[slug]` are dynamic (ƒ) |
| `npm audit --omit=dev --audit-level=high` | 0 vulnerabilities (unchanged from PR #8) |
| `semgrep scan --error` (p/typescript, p/nextjs, p/secrets) | 0 findings |

New unit tests (`tests/unit/lessons/`):

- `levels.test.ts` — level order, `code — label` formatting, level-code guard,
  URL param parsing (valid, unknown, empty, repeated, lowercase).
- `catalog.test.ts` — grouping returns all six levels in order including empty
  ones, lessons land under their own level, unknown levels are ignored, filter
  narrows/returns all/returns empty, word counting.
- `lesson-catalog.test.tsx` — AC 1 (h2 per level), AC 2 (only the selected level
  renders), **AC 3 (empty state names the level and links back)**, AC 5 (filter
  is a real link set with `?level=` hrefs, `aria-current="page"`, focus-visible
  ring class), AC 6 (h1 → h2 → h3 hierarchy), the summary line (count of the
  visible lessons; names the level when that level is empty), the empty-catalog
  panel, plus an axe scan with no serious/critical violations.
- `lessons-error.test.tsx` — the DB-failure state is a retry panel, never the
  empty-level or empty-catalog copy; `Try again` calls the boundary `reset()`;
  the raw error message is not shown.

## UI spec reconciliation (ui-spec.md §9)

The spec arrived after the first green CI run; all five deltas are now in this PR.

| # | Delta | Done |
|---|---|---|
| 1 | Chip accessible name matches the headings (`A1 — Beginner`) | done, see the note below |
| 2 | Empty-panel copy: `{code} — {label} has no lessons yet.` + `We are still writing this level. Every other level is available now.` | done |
| 3 | Filtered-empty summary names the level: `No lessons at C2 — Proficient.` | done |
| 4 | Card description clamped with `line-clamp-2` | done |
| 5 | `loading.tsx` skeleton + `error.tsx` retry panel | done (both) |

**Delta 1 needed a different fix than the spec proposed.** `aria-label="A1 — Beginner"`
on a chip whose visible text is `A1` / `Beginner` fails WCAG 2.5.3 (label in name) —
axe reported `serious: label-content-name-mismatch` on the live page. The separator
is now real text (`sr-only`), so the accessible name is computed as `A1 — Beginner`
and the visible text agrees with it. Same spoken result, no violation.

Additional states implemented from the spec, beyond the ACs:

- Empty catalog (all levels empty) renders **one** panel naming the seed command,
  not six "no lessons" panels.
- `error.tsx` uses a solid border + `Try again`, deliberately different from the
  dashed empty-level panel, so a query failure is never read as "the catalog is empty".

## Migration — proven from a clean database

```
$ npx prisma migrate dev --name add_lesson_and_word     # authored 20261201040657_add_lesson_and_word
$ DATABASE_URL="file:<tmp>/s003-clean.db" npx prisma migrate deploy
Applying migration `20261201025332_init_auth`
Applying migration `20261201040657_add_lesson_and_word`
All migrations have been successfully applied.

$ sqlite3 <tmp>/s003-clean.db ".tables"
Account  Lesson  Session  User  VerificationToken  Word  _prisma_migrations
```

Then the full path on a second empty database (`migrate deploy` + `prisma db seed`):

```
A1|2  A2|2  B1|2  B2|2      (C1 and C2 absent, on purpose)
8 lessons, 64 words
```

Seed is idempotent: a second `npm run db:seed` leaves `8 lessons, 64 words`.

## Seed content (sample data)

| Level | Lessons | Words |
|---|---|---|
| A1 | 2 | 16 |
| A2 | 2 | 16 |
| B1 | 2 | 16 |
| B2 | 2 | 16 |
| C1 | 0 | 0 |
| C2 | 0 | 0 |
| **Total** | **8** | **64** |

Source: `prisma/seed/lessons.json`; every description is prefixed `Sample lesson:`
and the file's `note` says it is placeholder content.

## Manual / browser checks (Playwright + axe, production build on :3210)

- `axe.run` on `/lessons` — **0 violations** (all impacts), re-run after the spec deltas.
- **Contrast re-check (post-merge):** with `color-contrast` *enabled* (real Chromium,
  not jsdom), `/lessons`, `?level=A1` and `?level=C1` all reported one serious
  violation: the selected chip's label line at `text-primary-foreground/80` measured
  ~3.8:1 on the blue fill. Fixed to full `text-primary-foreground` (~5.1:1) in the
  follow-up commit; all four views (desktop + 390px) are now 0 violations with
  contrast enabled. The ui-spec's claim that `/80` still met 4.5:1 was wrong.
- Keyboard pass: Tab order goes Skip link → header links → **All levels → A1 → A2 →
  B1 → B2 → C1 → C2**, every option a link with the right `?level=` href.
  Focused element computed `box-shadow` carries the ring (`ring-2` + offset) —
  see `screenshots/catalog-focus-ring.png`.
- Headings in the DOM: `H1 Lesson catalog`, then `H2 A1 — Beginner … H2 C2 — Proficient`,
  then `H3` per lesson title.
- `/lessons?level=C2` renders exactly one section: panel `C2 — Proficient has no lessons yet.`
  with `Back to all levels` → `/lessons`, and the summary line reads
  `No lessons at C2 — Proficient.`
- Summary line on `/lessons` is `8 lessons, 64 words across all levels.`; on
  `/lessons?level=A1` it is `2 lessons, 16 words at this level.`
- Chip accessible names are the full `A1 — Beginner … C2 — Proficient` forms, and
  axe reports no `label-content-name-mismatch` (the first `aria-label`-based fix
  did fail that rule — see the reconciliation section).
- `/lessons?level=Z9` returns 200 and shows the whole catalog (bad param is ignored).
- `/lessons/a1-greetings-and-introductions` returns 200 with the lesson title (AC 4);
  an unknown slug returns 404.

## Screenshots

- `screenshots/catalog-desktop.png` — all levels, 1280×900
- `screenshots/catalog-mobile.png` — all levels, 390×844
- `screenshots/catalog-empty-c1.png` — C1 empty state, desktop
- `screenshots/catalog-filter-a1-mobile.png` — A1 filter, mobile
- `screenshots/catalog-focus-ring.png` — keyboard focus on the A1 filter option
