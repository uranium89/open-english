# ADR-002: Folder structure

## Status
Accepted (🟢 low risk)

## Decision
`src/app`, `src/components`, `src/lib`, `src/server`, `src/styles`, `prisma/`, `tests/` (unit + e2e).

## Rationale
Standard Next.js App Router layout; keeps UI, server, and data layers separated.