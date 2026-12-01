# S-003 — test result

Date: 2026-12-01 · Branch: `story/S-003-lesson-catalog` · Owner: Tech Lead

All commands run on the story branch, locally, against `prisma/dev.db` seeded with
`npm run db:seed`.

## Automated gates (same commands CI runs)

| Command | Result |
|---|---|
| `npm run lint` (eslint + `tsc --noEmit`) | pass, no output |
| `npm run test` (vitest) | **65 passed** (11 files) — 20 new for this story |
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
  ring class), AC 6 (h1 → h2 → h3 hierarchy), plus an axe scan with no
  serious/critical violations.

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

- `axe.run` on `/lessons` — **0 violations** (all impacts).
- Keyboard pass: Tab order goes Skip link → header links → **All levels → A1 → A2 →
  B1 → B2 → C1 → C2**, every option a link with the right `?level=` href.
  Focused element computed `box-shadow` carries the ring (`ring-2` + offset) —
  see `screenshots/catalog-focus-ring.png`.
- Headings in the DOM: `H1 Lesson catalog`, then `H2 A1 — Beginner … H2 C2 — Proficient`,
  then `H3` per lesson title.
- `/lessons?level=C2` renders exactly one section: `No lessons at C2 — Proficient yet.`
  plus `Back to all levels` → `/lessons`.
- `/lessons?level=Z9` returns 200 and shows the whole catalog (bad param is ignored).
- `/lessons/a1-greetings-and-introductions` returns 200 with the lesson title (AC 4);
  an unknown slug returns 404.

## Screenshots

- `screenshots/catalog-desktop.png` — all levels, 1280×900
- `screenshots/catalog-mobile.png` — all levels, 390×844
- `screenshots/catalog-empty-c1.png` — C1 empty state, desktop
- `screenshots/catalog-filter-a1-mobile.png` — A1 filter, mobile
- `screenshots/catalog-focus-ring.png` — keyboard focus on the A1 filter option
