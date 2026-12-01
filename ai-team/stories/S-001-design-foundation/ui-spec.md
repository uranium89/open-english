# S-001 UI Spec — Design foundation

## Tokens (globals.css)
Define CSS variables per ai-team/DESIGN.md on `:root` and `.dark`. Map to Tailwind via `tailwind.config.ts` theme.extend.colors.

## Base layout
- `src/app/layout.tsx`: html lang, body with font-sans, skip link, `AppShell`.
- `src/components/layout/app-shell.tsx`: header (logo + nav), main (children), footer.
- Mobile nav via shadcn `Sheet` (hamburger < md).

## Navigation
- Desktop: horizontal nav links (Home, Lessons, Practice, Progress).
- Mobile: Sheet drawer with same links; focus trap + ESC close.

## Accessibility baseline
- Skip link to `#main`.
- Landmarks: header, nav, main, footer.
- Focus-visible styles (ring).
- axe scan on base layout (no serious/critical).

## Files to create
- `src/styles/globals.css`
- `src/app/layout.tsx`, `src/app/page.tsx`
- `src/components/layout/app-shell.tsx`, `mobile-nav.tsx`
- `tailwind.config.ts`, `components.json` (shadcn init)

## Blocker
No node/npm in this environment → cannot scaffold/run build, tests, or screenshots. Dev with toolchain must execute scaffolding and quality gates.