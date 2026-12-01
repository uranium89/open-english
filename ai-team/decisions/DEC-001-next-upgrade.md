# DEC-001: Upgrade Next.js 14 → 16 to fix critical security advisories
Status: DECIDED — upgrade to Next 16 + Vitest 4 (PO decision on stakeholder "decide for me" / "next phase")

## Why this needs a decision
`npm audit` reports 3 critical and 5 high advisories in Next 14.2.35 (RCE in Image Optimization, DoS in Server Components, response injection) and `tinypool` (RCE). There is no fixed Next 14.x; the only fix is a breaking major upgrade.

| Option | Cost/month | Time impact | If wrong | Hard to undo? |
|---|---|---|---|---|
| A (chosen) Upgrade to Next 16 + React 19 + Vitest 4 | 0 | ~1 sprint task, retest | App may break; fix or revert | No — revert is a git revert |
| B Stay on Next 14 and accept critical findings | 0 | 0 now | Known RCE/DoS exposure in production | No — but carries live security risk |

Recommendation: A. Shipping known critical RCE is unacceptable for a public app.
