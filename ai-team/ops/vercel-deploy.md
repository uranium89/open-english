# Runbook: make the Vercel deploy real

Status as of 2026-12-01: the deploy job **skips by design**. It runs only when all
three secrets exist; without them it prints a warning instead of failing. That was the
right call for Sprint 1, but it means the sprint review has no public URL.

## What is missing

| Secret | What it is | Where it comes from |
|---|---|---|
| `VERCEL_TOKEN` | personal access token, scoped to the team | Vercel → Account Settings → Tokens |
| `VERCEL_ORG_ID` | the **team** id, `team_…` (or your personal scope id) | `.vercel/project.json` after linking |
| `VERCEL_PROJECT_ID` | the **project** id, `prj_…` | same file |

## Verified facts (2026-12-01)

- The Vercel connection in OpenBot is authenticated, but its team scope is not
  authorised for this account: a project list returns `403 forbidden` for scope
  `uraniums-projects-fcbd27f7`.
- Approving that scope is a click only the account owner can make; OpenBot can then
  read the project list and fill in the two id secrets itself.

## Path A — approve the scope, let OpenBot finish it (fastest)

1. Ask OpenBot for the team-access approval link (it expires ~10 minutes, so request
   it when you are ready to click).
2. Approve the team and complete SSO if asked.
3. OpenBot retries, lists the projects, and reports the exact `VERCEL_ORG_ID` /
   `VERCEL_PROJECT_ID`, then sets all three secrets once you supply the token.
4. You still create `VERCEL_TOKEN` yourself — a token is a credential, and it is not
   something an agent should mint on your behalf.

## Path B — do it by hand (about 3 minutes)

```bash
cd /Users/vinhpham/Documents/GitHub/open-english
npx vercel login                      # browser sign-in
npx vercel link                       # pick the team, create or select the project
cat .vercel/project.json              # read orgId and projectId

# token: https://vercel.com/account/tokens → Create Token, scope = the team
gh secret set VERCEL_TOKEN
gh secret set VERCEL_ORG_ID --body "<orgId from project.json>"
gh secret set VERCEL_PROJECT_ID --body "<projectId from project.json>"

gh secret list                        # expect all three
```

Then prove it rather than assume it:

```bash
gh workflow run deploy.yml
gh run watch --exit-status            # the Deploy step must run, not skip
```

## Gotchas, each of which has cost someone an afternoon

1. **`VERCEL_ORG_ID` must be the team id**, not your personal user id. Using the user
   id authenticates as a person with no access to the team project → `403`.
2. **`npx vercel link` writes `.vercel/` into the repo.** It is in `.gitignore`?
   Check before committing; if not, add it. The ids are not secret but the folder is
   machine-specific.
3. **The build may need environment variables.** `next build` runs Prisma; if
   `DATABASE_URL` is not set on the Vercel project, the deploy fails at build time
   even though the secrets are correct. Set the project env vars in the Vercel
   dashboard — not in GitHub secrets, they are not passed through.
4. **A skipped job is not a passing job.** The preflight exists so a missing secret is
   loud; once the secrets exist, check that the Deploy step actually executed.

## Recommendation

Do Path A now, because it is one click and removes the only remaining unknown in the
sprint review. If you would rather not, Path B is fine and Sprint 2 ships with a local
demo — but say "skip until launch" explicitly so the review records an accepted risk
instead of an unexplained gap.
