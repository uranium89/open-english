# DEC-002: Release mechanism, and the commit convention that makes it work

Status: **Proposed — needs one decision from the stakeholder**
Date: 2026-12-01
Owner: Scrum Master

## The problem, precisely

Two rules are in force and they cannot both hold:

| Source | Rule |
|---|---|
| Channel instructions | `semantic-release` only; never edit version / CHANGELOG / tags by hand |
| `PROCESS.md` | one manual tag per sprint (`v0.2.0`), cut at review; version recorded in `package.json` |

And neither is implemented. Checked on `main` at `00748ed`:

- no `.releaserc` / `release.config.*`
- no release workflow — `.github/workflows/` has only `quality.yml` and `deploy.yml`
- `semantic-release` is not a dependency
- `package.json` version is `0.1.0`; the only tag is `v0.1.0`; no GitHub Release exists beyond it

**The bigger finding:** semantic-release decides the next version from commit
messages on `main`. Our commits are not conventional. Of the last 20, **12 fail the
`type(scope): subject` shape**, and the story PRs — the ones that actually land on
`main` — are titled `S-003: Browse lesson catalog by level`, which `PROCESS.md`
mandates. semantic-release would parse that as nothing and **release nothing, forever**,
while the pipeline reports success. That is the same failure shape as the three
green-but-wrong gates already recorded: a check that passes because it is looking at
nothing.

## Options

### Option A — semantic-release, with the commit convention fixed first (recommended)

Cost: about half a day, once. Fits inside the one non-story slot already reserved
for Sprint 2. Matches the channel rule, so nothing has to be re-decided later.

1. **Change the title convention** (this is the part people skip):

   | Today | Becomes |
   |---|---|
   | `S-003: Browse lesson catalog by level` | `feat(S-003): browse lesson catalog by level` |
   | `S-004: Complete a vocabulary lesson` | `feat(S-004): complete a vocabulary lesson` |
   | docs-only change | `docs: …` |

   The story ID moves into the scope, so traceability survives — a release note still
   says which story shipped. Squash-merge must use the **PR title** as the commit
   subject (GitHub's default), because that is what semantic-release reads.

2. `.releaserc.json`:

   ```json
   {
     "branches": ["main"],
     "plugins": [
       "@semantic-release/commit-analyzer",
       "@semantic-release/release-notes-generator",
       "@semantic-release/github"
     ]
   }
   ```

   Deliberately no `@semantic-release/npm` and no `@semantic-release/changelog`:
   this is an app, not a published package, and the channel rule forbids hand-edited
   version files. `github` publishes the Release; the tag comes with it.

3. `.github/workflows/release.yml`:

   ```yaml
   name: Release
   on:
     push:
       branches: [main]
   permissions:
     contents: write
     issues: write
     pull-requests: write
   jobs:
     release:
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@v4
           with: { fetch-depth: 0 }
         - uses: actions/setup-node@v4
           with: { node-version: 20, cache: npm }
         - run: npm ci
         - run: npx semantic-release
           env:
             GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
   ```

   `fetch-depth: 0` is required: the default shallow clone hides the tags and history
   semantic-release needs, and it then silently no-ops.

4. First release: `v0.1.0` already exists as a tag, so the first `feat:` commit after
   this lands produces **v0.2.0** on its own. Nothing to tag by hand.

**Residual risk:** a `feat:` commit merged before the workflow exists is simply not
released by it — semantic-release only looks forward from the last tag, and the tag
is on `main` history, so this is benign. The real risk is a broken commit title
slipping through; mitigation is the PR title check below.

**Optional guard (cheap, recommended):** a CI step that fails a PR whose title is not
`^(feat|fix|docs|chore|refactor|test|build|ci|perf|style)(\(.+\))?!?: .+`. Without it
the convention decays in a week and nobody notices until a release comes out wrong.

### Option B — manual tags, rule amended

Cost: zero now, ongoing discipline forever. It works today and needs no config, but it
directly contradicts the channel rule, so the rule must be edited rather than quietly
ignored. It also keeps the human step that Sprint 1 already got wrong once (the
review shipped while `main` was red).

## Recommendation

**Option A.** The channel rule is the stakeholder's own, the repo is pre-1.0 with a
clean tag history, and the fix is half a day. It converts "did anyone remember to
tag?" into a property of the commit.

## Who does what

| Step | Owner |
|---|---|
| Confirm Option A (or B) | stakeholder |
| `PROCESS.md`: replace the manual-tag section with the convention above | Scrum Master (done in this pass, on Option A assumed) |
| Add `.releaserc.json`, `release.yml`, devDependency | Tech Lead, via a PR on the reserved non-story slot |
| PR-title check in `quality.yml` | Tech Lead, same PR |
| Create the Release/close the milestone at sprint end | automatic once wired |

## If Option B is chosen instead

Revert the `PROCESS.md` edit from this pass, keep the manual-tag section, and remove
the release gap from the sprint review. The rest of this document still applies: the
commit convention is worth fixing either way, because release notes generated from
`S-003: …` titles are unreadable.
