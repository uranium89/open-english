# Sprint 1: Design foundation + auth

## Sprint goal
Ship the design foundation (theme, tokens, base layout, accessibility baseline) and email/password auth so the app has a consistent shell and users can sign up and log in.

## Ordered stories
1. **S-001 — Design foundation** (Designer Lead). Must be Done before any other UI story starts.
2. **S-002 — User can sign up and log in** (Tech Lead). Spec may start; coding waits for S-001 Done.

## What the stakeholder can try
- After S-001: an accessible, responsive base layout with navigation on phone and desktop.
- After S-002: sign up, log in, log out, with errors on bad credentials.

## Risks / blockers
- No `node`/`npm` toolchain in this environment (scanners, build, test, screenshots cannot run here). Logged in `ai-team/RISKS.md`.
- `gh` now installed and authenticated; push/PR workflows work.
- S-001→S-002 ordering gate must be respected.
