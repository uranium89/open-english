# ADR-001: Application stack

## Status
Proposed (🔴 depends on UNKNOWN guardrails)

## Decision
Next.js 14 (App Router) + TypeScript + Tailwind CSS + shadcn/ui; Prisma ORM; SQLite (dev) / Postgres (prod); NextAuth.js (email+password); Vitest + Playwright.

## Rationale
Sensible, well-known defaults for a web app with UI; large ecosystem; accessible component library; easy local dev. Tech-tooling choices 🟢; data/auth/hosting choices 🔴 pending guardrails.

## Consequences
- Team needs Node/TS skills (available).
- 🔴 Hosting, scale, budget, auth method, data residency pending stakeholder input.