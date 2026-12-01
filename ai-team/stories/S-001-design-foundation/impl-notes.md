# S-001 Implementation Notes — Design foundation

**Status:** Implemented; build, lint and unit/a11y tests pass. QA verification pending.
**Date:** 2026-12-01
**Owner:** Tech Lead

## What was built

Next.js 14 (App Router) + TypeScript + Tailwind + shadcn/ui scaffold at the repository root, with the design tokens, base layout, navigation and accessibility baseline from `ai-team/DESIGN.md` and `ui-spec.md`.

### Files

| File | Purpose |
| --- | --- |
| `package.json`, `package-lock.json` | Next 14.2.35, React 18.3.1, TS 5.9, Tailwind 3.4, shadcn/ui deps, Vitest + axe-core |
| `tsconfig.json` | Strict TS, `@/*` → `src/*` |
| `next.config.mjs` | React strict mode |
| `postcss.config.mjs` | Tailwind + autoprefixer |
| `tailwind.config.ts` | Token → Tailwind color/font/radius/size mapping, dark mode via `class` |
| `components.json` | shadcn/ui config (default style, CSS variables) |
| `.eslintrc.json` | `next/core-web-vitals` |
| `src/styles/globals.css` | Light `:root` + `.dark` CSS variables, base styles, skip-link utility, global focus ring |
| `src/lib/utils.ts` | shadcn `cn()` helper |
| `src/components/ui/button.tsx` | shadcn Button (44px default/icon sizes) |
| `src/components/ui/sheet.tsx` | shadcn Sheet for the mobile drawer |
| `src/components/layout/nav-items.ts` | Shared nav list (Home, Lessons, Practice, Progress) |
| `src/components/layout/app-shell.tsx` | Header + desktop nav + main + footer landmarks |
| `src/components/layout/mobile-nav.tsx` | Sheet drawer with focus trap, ESC close, labelled title/description |
| `src/app/layout.tsx` | `lang="en"`, metadata, skip link, AppShell, global CSS import |
| `src/app/page.tsx` | Home page using tokens, headings, CTAs and feature cards |
| `tests/unit/app-shell.test.tsx` | Landmark/nav assertions + axe-core serious/critical scan |
| `vitest.config.ts`, `tests/setup.ts` | Vitest (jsdom) + jest-dom matchers |

## Verification results

Commands run with Node 20.18.1 (`~/.local/bin` on PATH):

| Gate | Command | Result |
| --- | --- | --- |
| Lint + types | `npm run lint` (`next lint && tsc --noEmit`) | ✅ No ESLint warnings or errors; tsc clean |
| Unit + a11y | `npm run test` (Vitest + axe-core) | ✅ 1 file, 2 tests passed |
| Production build | `npm run build` | ✅ Compiled; 4/4 static pages; `/` 175 B, 96.1 kB first load |
| Runtime smoke | `npm run start` + `curl localhost:3011` | ✅ HTTP 200; skip link, `aria-label="Main"` nav and hero render |
| Dependency audit | `npm audit --audit-level=high` | ⚠️ 12 vulnerabilities (4 moderate, 5 high, 3 critical) — see Security |

Axe scan covers the base layout only, with `color-contrast` disabled because jsdom has no layout engine. Contrast is enforced by the DESIGN.md token pairings and must still be checked in a real browser.

## Implementation decisions / deviations

- **Global CSS location** is `src/styles/globals.css` (per `ui-spec.md` and `ARCHITECTURE.md` folder layout), not `src/app/globals.css`.
- **Dark theme values** are not specified in DESIGN.md ("dark follows the same scale"), so `.dark` values are derived from the same hues; they are the one invented part of the palette and should be confirmed by the Designer.
- **No custom fonts** (`next/font` not used) because DESIGN.md mandates system fonts.
- **Navigation** is a shared list rendered twice (desktop bar, mobile drawer); no active-route highlighting yet — not required by S-001, noted as a follow-up.
- **Touch targets**: default and icon buttons are 44px (`h-11`); nav links use `min-h-11`.
- **Skip link** is a `globals.css` utility (`.skip-link`), off-screen until focused; `main` has `tabIndex={-1}` so focus moves correctly.
- **Tests** use `axe-core` directly rather than `jest-axe` so the matcher does not depend on Jest globals.

## Not done / follow-ups

- **E2E, screenshot, Lighthouse not run**: no Chrome/Chromium or Playwright browsers on this host. Commands remain as documented in DESIGN.md (`npm run test:e2e`, `npx playwright screenshot`, `npx lighthouse`). A QA run on a machine with a browser is needed to close the visual gate.
- **No S-002 code started**, per instruction. S-002 now has `ui-spec.md` and `threat-model.md`; its coding still waits for S-001 to be marked Done.
- **Design components** `LessonCard`, `VocabCard`, `ExerciseOption` are defined in DESIGN.md but belong to later stories; only the design-foundation components exist.
- Nothing was committed or pushed; files are in the shared workspace for the PO/orchestrator to sync.

## Security

`npm audit` reports 12 advisories. Runtime exposure is in `next@14.2.35` (including critical RCE in the Image Optimization API for AVIF/SVG and DoS in Server Components/Actions) and Next's bundled PostCSS. Dev-only advisories are in `vitest`/`tinypool`/`vite`/`esbuild`/`eslint-config-next`.

There is no fixed 14.x release; the audit fix proposes `next@16.4.6` (breaking). Because ARCHITECTURE.md pins Next 14, this needs an ADR decision. Until then, avoid `next/image` with remote/AVIF/SVG input; `images.unoptimized` is a possible interim mitigation. Logged in `ai-team/RISKS.md`.
