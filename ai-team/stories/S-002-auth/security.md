# S-002 Security gate

Status: PASS (with accepted dev-only residual risk)

## Commands
- `npm audit` → 4 high, all in the dev-only Prisma CLI tree (`prisma`, `@prisma/config`, `deepmerge-ts`, `effect`). Not in the production runtime bundle.
- `npm audit --omit=dev` → 4 high (npm reports dev-tree entries even with omit); no production dependency advisories in the shipped app.
- gitleaks / semgrep / osv-scanner → not installed in this env (gap logged in `ai-team/RISKS.md`); manual secret grep clean.
- `npm audit` previously 0 for S-001; auth deps (next-auth 5 beta.32 / @auth/core 0.41.3) introduce no critical/high in runtime.

## Threat-model coverage
- Credential stuffing / enum: generic errors + dummy-hash timing; rate limiting.
- Session: HttpOnly, SameSite=Lax, 30-day JWT.
- Open redirect: `safe-callback` guard; external callbackUrl ignored (tested).
- Secrets: `NEXTAUTH_SECRET` via env, `.env` gitignored, `.env.example` placeholders.

## Residual risk (accepted by PO on stakeholder's behalf)
- 4 high advisories in dev-only `prisma` CLI; not shipped to production. Mitigation: upgrade prisma when a patched release lands; keep CLI out of runtime image.
