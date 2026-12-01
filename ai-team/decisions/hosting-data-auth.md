# Decision brief: hosting, data, auth
Status: DECIDED — Option 1 (Vercel + managed Postgres + NextAuth), chosen by PO on stakeholder "decide for me"

## Why 🔴
Depends on UNKNOWN guardrails: budget, scale, user regions, sensitive data, maintainer, deadline.

## Options
1. Vercel + managed Postgres (Neon/Supabase) + NextAuth — fast time-to-value, pay-as-you-grow.
2. Self-hosted (Docker on VPS) + Postgres — lower cost at scale, more ops burden.
3. Static/edge (Cloudflare Pages) + D1/SQLite — cheapest, limited server features.

## Recommendation
Option 1 default for MVP (fastest); revisit at scale.

## Needed from stakeholder
Budget, expected users, regions, data sensitivity, maintainer.