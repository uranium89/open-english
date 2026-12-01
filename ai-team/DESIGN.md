# Design system — Open English

UI direction (decided): friendly, accessible, mobile-first; neutral palette with one accent; system fonts; shadcn/ui defaults; WCAG 2.1 AA.

## Tokens

### Colors (CSS variables, light theme; dark follows same scale)
- `--background`: 0 0% 100%
- `--foreground`: 222 47% 11%
- `--muted`: 210 40% 96%
- `--muted-foreground`: 215 16% 47%
- `--accent`: 221 83% 53% (single accent: blue)
- `--accent-foreground`: 210 40% 98%
- `--destructive`: 0 84% 60%
- `--border`: 214 32% 91%
- `--ring`: 221 83% 53%

### Typography
- Font family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif (no custom fonts).
- Scale: 12 / 14 / 16 / 18 / 20 / 24 / 30 / 36 px; base 16px.
- Line height: 1.5 body, 1.2 headings.

### Spacing & radius
- Spacing scale: 4, 8, 12, 16, 24, 32, 48, 64 px (Tailwind default).
- Radius: `--radius` 0.5rem; sm 0.25, md 0.5, lg 0.75, xl 1rem.

### Breakpoints (mobile-first)
- sm 640px, md 768px, lg 1024px, xl 1280px.

## Components (shadcn/ui defaults)
Button, Input, Card, Dialog, DropdownMenu, Tabs, Toast, Tooltip, Avatar, Badge, Progress, Separator, Sheet (mobile nav), Skeleton, Form (react-hook-form + zod).

Custom: `AppShell` (header + nav + main), `LessonCard`, `VocabCard`, `ExerciseOption`.

## Accessibility (WCAG 2.1 AA)
- Contrast ≥ 4.5:1 text, ≥ 3:1 large text/UI.
- Focus visible on all interactive elements; keyboard operable.
- Touch targets ≥ 44x44px.
- Semantic landmarks (header, nav, main, footer); skip link.
- `aria-live` for exercise feedback.

## Visual check commands
- Unit/a11y: `npm run test` (Vitest + jest-axe on base layout).
- E2E + a11y: `npm run test:e2e` (Playwright + axe-core scan).
- Lighthouse: `npx lighthouse http://localhost:3000 --preset=desktop --output=html`.
- Screenshot (Playwright): `npx playwright screenshot --full-page http://localhost:3000 /tmp/home.png`.

Tools: Playwright, axe-core, @axe-core/playwright, lighthouse. Not installed in this environment (no node/npm); install in dev container/CI before first run (see RISKS).