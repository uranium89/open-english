# Release runbook

Version is produced by `semantic-release` from commit subjects on `main`. Nobody
edits `package.json` `version`, `CHANGELOG`, or tags by hand. Policy:
`ai-team/PROCESS.md` § Release and versioning; decision: `decisions/DEC-002` (Option A).

## The one rule that matters

A squash-merged PR's **title becomes the commit subject on `main`**, and that
subject is the only input semantic-release reads. The `pr-title` job in
`quality.yml` fails a PR whose title is not Conventional Commits.

| Title | Result on merge |
|---|---|
| `feat(S-004): complete a vocabulary lesson` | MINOR → `v0.2.0` |
| `fix: readable label on the selected level chip` | PATCH → `v0.2.1` |
| `chore(release): wire semantic-release` | no release |
| `docs: mark S-004 Done` | no release |
| `S-003: Browse lesson catalog by level` | **no release, job still green** |

## Where it runs

`.github/workflows/release.yml`, on every push to `main`. It needs
`fetch-depth: 0` (shallow clone = no tags = no release) and `contents: write`
to create the tag and Release. `GITHUB_TOKEN` is the only credential; it is
provided by GitHub, not a repo secret.

## Verify a release actually happened

A green Release job is not evidence — a run with nothing to release also exits 0.
Check the artifact:

```bash
git fetch --tags
git tag -l                        # the expected new tag is present
gh release view v0.2.0            # notes exist, with story IDs from (S-XXX) scopes
git log --oneline v0.1.0..v0.2.0  # the commits the release covers
```

## When nothing is released

1. `git log --oneline <last-tag>..main` and look at the subjects.
2. Every subject with no `type:` is invisible to the analyzer.
3. A `feat:`/`fix:` that predates the tag but sits after it is still counted, so
   one conventional merge is enough to flush a backlog of ignored commits.

Dry run before merging a change to the release config:

```bash
GITHUB_TOKEN=$(gh auth token) npm run release:dry
```

## Known behaviour

- Releases happen **per merge**, not once per sprint. One `feat:` per sprint
  gives one minor per sprint; several give several.
- `GITHUB_TOKEN`-created releases do not trigger other workflows. Deploy is
  bound to `push: main`, not to `release`.
- `node_modules` for semantic-release is large (~400 packages). That is normal;
  it is the price of the plugin model.
