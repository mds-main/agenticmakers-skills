---
name: neon-cost-efficiency
description: Makes Neon Postgres databases cost-efficient and surge-scalable with zero breakage, zero downtime and zero UX degradation. Covers day-one defaults for new apps and audits for existing projects across Launch vs Scale pricing, autoscaling ceilings, scale-to-zero wake discipline, build-time migrations, Neon Auth caching, event-driven wakes, TOAST avoidance, bulk writes and online indexing. Use when building on Neon, cutting compute CU-hrs or scaling for traffic spikes.
license: MIT
metadata:
  version: "4.5.0"
  author: Agentic Makers
  homepage: https://agenticmakers.app/en/guide/skills
---

# Neon Postgres cost efficiency and surge scalability

Cut Neon compute (`CU-hrs`) waste — typically **95–99% of every Neon bill** — while keeping databases fast, zero-downtime, and ready to absorb sudden viral or multi-tenant demand spikes. Every change obeys four non-negotiable rules:

1. **Zero breakage** — never alter schema contracts, break active queries, or drop required indexes or backups.
2. **Zero UX degradation** — active users get equal or faster latency and freshness; savings come from stopping idle wakes, trimming bloated indexes/working sets, and caching read-mostly paths.
3. **Zero downtime** — production maintenance uses only online operations (`CREATE INDEX CONCURRENTLY`, `REINDEX INDEX CONCURRENTLY`, `VACUUM ANALYZE`). Never run blocking `VACUUM FULL` on a live production database.
4. **Surge-scalable by default** — unused `max_cu` ceiling costs **$0.00**. Keep `min_cu = 0.25` for lean idle/steady-state billing and set a generous `max_cu = 4–8 CU` on active production endpoints so sudden traffic surges scale instantly without hitting CPU or RAM walls.

## Choose your mode

| Situation | Start here | Read |
| --- | --- | --- |
| **New project** (building on Neon from scratch) | Apply the **Day-one defaults** below as you add the DB, migrations, auth, and crons | `references/pricing-and-scaling.md`, `references/audit-and-patterns.md` |
| **Existing project** (high Neon bill or `CU-hrs` audit) | Run the **Telemetry-first audit loop** below; never guess before measuring hourly `CU-hrs` and `pg_stat_*` | `references/audit-and-patterns.md`, `references/pricing-and-scaling.md` |
| **Pricing tier or scaling review** (Free vs Launch vs Scale) | Run the break-even and working-set math before changing tiers | `references/pricing-and-scaling.md` |

Pair this skill with `neon-postgres` (Neon SDK, branching, SQL mechanics) and `vercel-cost-efficiency` (Edge caching, build/cron hygiene, region colocation). Never print `DATABASE_URL`, Neon API keys, or `.env*` values.

## Day-one defaults (new projects)

Bake these in as each piece is added so your database sleeps when idle, stays at `0.25 CU` during normal traffic, and bursts effortlessly under spikes:

1. **Set surge-ready autoscaling (`0.25–8 CU`):** Configure active production endpoints to `min_cu = 0.25`, `max_cu = 4–8 CU` (or `0.25–4` on lightweight control-plane DBs) with scale-to-zero enabled (5 min on Launch). Cap read-only replicas, archived apps, and temporary backup branches at `0.25–1` or `0.25–2 CU`.
2. **Colocate Neon with app compute:** Create the Neon project in the same AWS region as Vercel's `regions` / `functionDefaultRegions` (e.g., `aws-eu-central-1` ↔ `fra1`, `aws-us-east-1` ↔ `iad1`).
3. **Run migrations at build time, never on cold start:** Apply SQL migrations once per deploy during the production build (`next build && npm run db:deploy`). Never run `ensureSchema()` or `migrate()` inside `instrumentation.ts` or serverless cold-start hooks, where bots and 404s will wake Neon for 5 minutes on every cold start.
4. **Stop auth from waking Neon on anonymous traffic:** With Neon Auth / Better Auth, set `cookies.sessionDataTtl` to `1800`–`3600` (30–60 min vs the 5-min default) and fast-return `200 null` (`Cache-Control: no-store`) on `GET /api/auth/get-session` whenever no session cookie, `Authorization` header, or OAuth verifier query param is present.
5. **Respect the 5-minute scale-to-zero multiplier on crons:** On Launch, every single wake bills at least 5 minutes (`*/15` = 96 wakes/day = ≥240 active hours/month even with zero users!). Replace frequent idle DB polling with **event-driven coalesced wakes** (a durable workflow `sleep()` triggered on real writes with a per-tenant coalescing window + a 6h–12h cron backstop), or align necessary infrequent crons onto shared minutes (`:00` / `:30`).
6. **Keep background workers sleep-friendly:** Set `DB_POOL_MIN_CONN = 0` so idle connections don't pin compute, and use a long idle poll interval (e.g., `600s`–`900s`) paired with an instant in-process or event wakeup when new work arrives.
7. **Keep the working set under 768 MB (`0.25 CU` RAM limit):** Crossing ~75% of `0.25 CU`'s 1 GB RAM pins Neon at `0.50 CU`, silently doubling the compute bill. Skip writing unchanged/default time-series rows, batch mutations into single bulk `unnest()` upserts, and enforce retention pruning on job-run/log tables.
8. **Keep TOASTed blobs out of list and public queries:** Never `SELECT` large base64/binary/text columns in list endpoints, sitemaps, or leaderboards. Return a boolean (`octet_length(col) > 0`), serve media from dedicated CDN-cached routes, and cache public read-heavy queries.
9. **Index hot filters online and gate browser pollers:** Add targeted indexes with `CREATE INDEX CONCURRENTLY` for frequent lookups/sorts, and pause client polling whenever `document.visibilityState === "hidden"` (with instant refresh on focus/return).
10. **Keep branches clean:** Delete merged preview branches automatically and put an expiry plan on temporary backup branches.

## Telemetry-first audit loop (existing projects)

1. **Measure hourly compute first (read-only):** Inspect Neon consumption history (`consumption_history/v2/projects` via Neon API/MCP/CLI) per project to find which databases drive the bill and whether each is (a) **awake 24/7 at `0.50+ CU`** (working-set/bloat or heavy write loop), (b) **awake 24/7 at `0.25 CU`** (frequent crons or worker polls), or (c) **waking repeatedly while idle** (cold-start migrations, guest auth calls, client polling).
2. **Audit endpoint configs and pricing tier:** Check `autoscaling_limit_min_cu`, `autoscaling_limit_max_cu`, `suspend_timeout_seconds`, and extra branches/replicas across all projects. Run the Launch vs Scale break-even check (`references/pricing-and-scaling.md`) — staying on **Launch ($0.106/CU-hr)** almost always beats **Scale ($0.222/CU-hr, 2.09×)** unless a specific app requires SOC 2/HIPAA/IP Allow (in which case isolate only that app into its own Scale org).
3. **Inspect live Postgres telemetry (read-only):** Run the `pg_stat_user_tables`, `pg_stat_user_indexes`, and relation/TOAST size queries in `references/audit-and-patterns.md` to spot multi-million sequential scans, bloated B-tree indexes, dead tuples, oversized TOAST tables, and noisy `schema_migrations` scans.
4. **Fix DB bloat and missing indexes online first (free and technical: do it, then tell the person in one line):** Run `CREATE INDEX CONCURRENTLY`, `REINDEX INDEX CONCURRENTLY`, and `VACUUM ANALYZE` on affected tables/indexes. Shrinking bloated indexes often drops a pinned `0.50 CU` compute back to `0.25 CU` within minutes with zero downtime.
5. **Ship small, tested code slices:** Apply build-time migrations, auth fast-returns + `sessionDataTtl`, event-driven coalesced wakes, TOAST-free projections, bulk `unnest()` writes, and visibility-gated pollers one cohesive slice at a time. Run full local `lint`, `typecheck`, `test`, and `build` before deploying.
6. **Verify live hourly drops:** Confirm HTTP 200 smoke checks and anonymous `get-session` fast-paths on production, then check Neon endpoint states (`idle` transitions) and hourly `CU-hrs` over the next 2–24 hours to verify the sustained reduction.

## References

- `references/pricing-and-scaling.md` — Neon billing anatomy, Free vs Launch vs Scale pricing math, multi-org compliance isolation, `goalCU` working-set mechanics, and the surge-scalability ceiling law (`0.25–8 CU`).
- `references/audit-and-patterns.md` — safe read-only Neon & Postgres diagnostic queries plus concrete code patterns for build-time migrations, auth wake prevention, event-driven durable wakes, TOAST-free reads, bulk `unnest()` writes, and zero-downtime online maintenance.
