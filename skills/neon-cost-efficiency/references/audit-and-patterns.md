# Neon audit queries and proven cost-efficiency patterns

## 1. Safe read-only diagnostic workflow

Never print `DATABASE_URL`, Neon API keys, or `.env*` values. Use Neon MCP tools, `neonctl`, or read-only SQL via a project helper.

### Step A — Measure hourly `CU-hrs` and endpoint settings (Neon API / MCP)
- Query organization project consumption (`consumption_history/v2/projects`, hourly granularity over the last 72h–7d) to rank projects by `compute_time_seconds` / `CU-hrs`.
- Classify each project's hourly CU curve:
  - **Flat `0.50+ CU/hr`:** Working set / index bloat / sequential scan pinning RAM above 768 MB (or `min_cu >= 0.5`).
  - **Flat `0.25 CU/hr`:** Awake 24/7 due to crons (`<= 5 min`), always-on workers, or continuous live traffic.
  - **Sawtooth `0.08–0.22 CU/hr` on quiet apps:** Repeated 5-minute wakes from `*/15`–`*/30` crons, cold-start migrations, anonymous auth checks, or background browser pollers.
- Inspect every branch/endpoint's `autoscaling_limit_min_cu`, `autoscaling_limit_max_cu`, `suspend_timeout_seconds`, and `current_state` (`active` vs `idle`).

### Step B — Read-only Postgres telemetry queries

```sql
-- 1. Largest tables, indexes, and TOAST storage (working-set pressure check)
SELECT
  schemaname,
  relname,
  pg_size_pretty(pg_relation_size(relid)) AS heap_size,
  pg_size_pretty(pg_indexes_size(relid)) AS index_size,
  pg_size_pretty(pg_total_relation_size(relid) - pg_relation_size(relid) - pg_indexes_size(relid)) AS toast_size,
  pg_size_pretty(pg_total_relation_size(relid)) AS total_size,
  n_live_tup,
  n_dead_tup
FROM pg_stat_user_tables
ORDER BY pg_total_relation_size(relid) DESC
LIMIT 20;

-- 2. Sequential scan hotspots (missing indexes forcing full reads into LFC)
SELECT
  schemaname, relname, seq_scan, seq_tup_read, idx_scan, n_live_tup
FROM pg_stat_user_tables
WHERE seq_scan > 100 AND n_live_tup > 500
ORDER BY seq_tup_read DESC
LIMIT 20;

-- 3. Large or unused indexes (bloat & write-amplification candidates)
SELECT
  s.schemaname, s.relname AS table_name, s.indexrelname AS index_name,
  pg_size_pretty(pg_relation_size(s.indexrelid)) AS index_size,
  s.idx_scan, s.idx_tup_read
FROM pg_stat_user_indexes s
ORDER BY pg_relation_size(s.indexrelid) DESC
LIMIT 25;
```

Watch specifically for high `seq_scan` counts on `schema_migrations` / `_migrations` (smoking gun for cold-start migrations!) and `index_size` wildly larger than `heap_size` (smoking gun for B-tree bloat pinning compute at `0.50 CU`).

---

## 2. Proven patterns (new and existing projects)

### Pattern 1 — Build-time migrations, never cold-start DDL
Calling `ensureSchema()` or `migrate()` inside `instrumentation.ts` or runtime startup wakes Neon on every serverless cold start — including bots hitting 404s.

- Run migrations once per deploy in the production build command:
  ```json
  {
    "scripts": {
      "build:vercel": "next build && npm run db:deploy"
    }
  }
  ```
- In `instrumentation.ts` (if retained for local `next dev`), explicitly skip runtime migrations when `process.env.VERCEL_ENV === "production"` (or run only when an explicit local opt-in flag is set).
- Result: zero cold-start DB connections from bots/404s; migrations remain atomic and fail the build safely before swapping production traffic.

### Pattern 2 — Stop Neon Auth / Better Auth from waking the DB on guests
Default auth setups often have a 5-minute cookie cache TTL and forward *every* anonymous visitor's `GET /api/auth/get-session` to Neon Auth / Postgres.

1. **Raise `sessionDataTtl`:** Set `cookies: { sessionDataTtl: 1800 }` (30 min) or `3600` (60 min) in your Neon Auth / Better Auth server config so signed-in users validate from their signed cookie cache instead of hitting the DB every 5 minutes (while logout/revocation still clears the cookie immediately).
2. **Fast-return `null` for anonymous `GET /api/auth/get-session`:** Before forwarding `GET /api/auth/get-session` to Neon Auth, inspect the request:
   - If the `Cookie` header contains **no** auth session cookie (`neon-auth` or `better-auth`, including `__Secure-` / `__Host-` prefixes),
   - **AND** there is no `Authorization` header,
   - **AND** there is no `neon_auth_session_verifier` query param (OAuth callback exchange),
   - immediately return `new Response("null", { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } })`.
3. **Avoid redundant client `/api/auth/token` polls:** Never run periodic session keepalive timers for signed-out visitors.

Result: Viral anonymous traffic to landing, pricing, blog, or shared pages hits **0 Neon DB queries**.

### Pattern 3 — Cron wake discipline & event-driven coalesced durable wakes
On Neon Launch, every wake bills **at least 5 minutes**:

| Cron cadence | Wakes / day | Min billed active time / month (idle DB) |
| --- | ---: | ---: |
| `*/5 * * * *` | 288 | **~720 hrs/mo (100% awake 24/7)** |
| `*/15 * * * *` | 96 | **~240+ hrs/mo** |
| `*/30 * * * *` | 48 | **~120+ hrs/mo** |
| `0 * * * *` (hourly) | 24 | **~60+ hrs/mo** |
| `0 */6 * * *` (6h backstop) | 4 | **~10 hrs/mo** |

- **Replace frequent idle polling with event-driven coalesced wakes:** When an app needs timely follow-up work (e.g., finalizing a session or processing an uploaded batch), do **not** poll the DB every 15 minutes 24/7. Instead:
  1. When a real write occurs (session start / soft-stop / job enqueue), trigger a lightweight durable workflow (e.g., Vercel Workflow) keyed/coalesced per tenant with a short window (e.g., 2 minutes) that calls `sleep(...)` and then processes only that tenant.
  2. Move the global cron sweep from `*/15` to a **`0 */6 * * *`** (6h) or `12h` safety backstop.
  - This **improves** real-user SLA (e.g., ≤15 min → ~2 min), cuts idle DB wakes by **>95%**, and scales horizontally per tenant under sudden surges!
- **Align necessary crons to shared minutes:** If two independent crons both wake the same DB (e.g., nightly sync at `:30` and maintenance every 30 min), align them (`*/30` + `30 3 * * *`, or hourly at `:07` together) so they share one 5-minute wake window instead of creating separate wakes.
- **Background worker idle hygiene:** Configure persistent workers (Python/Node) with `min_size = 0` (`DB_POOL_MIN_CONN = 0`) and long idle polling intervals (`600s`–`900s`) paired with an instant in-process/event wakeup whenever work is queued.

### Pattern 4 — Working-set hygiene, TOAST avoidance, and bulk writes
- **Never write unchanged/default time-series rows:** Before inserting periodic tick/snapshot rows, skip models/entities whose values are unchanged defaults. Keep retention pruning tight (e.g., 30–35 days on `job_run` / telemetry logs) so tables don't drift past the 768 MB `0.25 CU` working-set threshold.
- **Replace per-row loops with bulk `unnest()` upserts:** Turn 50–400 sequential `INSERT ... ON CONFLICT` or `UPDATE` statements per tick into **1** parameterized `INSERT ... SELECT * FROM unnest($1::text[], $2::numeric[], ...)` query. Combine multi-query health/dashboard checks into a single CTE.
- **Avoid TOAST reads on public listings, leaderboards, and sitemaps:** Never `SELECT` multi-hundred-KB base64 image/thumbnail/blob columns in list queries. Project `octet_length(image_data) > 0 AS has_image`, return a dedicated CDN-cached image route URL (`/items/[id]/cover`), and cache public list responses (`300s` server cache or `revalidateTag`).

### Pattern 5 — Zero-downtime online indexing & bloat cleanup (`CONCURRENTLY` only)
When `pg_stat_user_tables` / `pg_stat_user_indexes` reveal multi-million sequential scans or massive index bloat (e.g., hundreds of MB of dead index pages after pruning rows):

```sql
-- Add missing composite index without blocking reads or writes
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_jobs_request_created
  ON public.batch_jobs (request_id, created_at DESC);

-- Reclaim dead B-tree index pages online (zero table lock; run one index at a time)
REINDEX INDEX CONCURRENTLY public.price_tick_p202611_pkey;

-- Refresh planner statistics and reclaim dead heap space online
VACUUM ANALYZE public.batch_jobs;
```

- **Rules:** Always execute `CONCURRENTLY` statements outside a transaction block, verify `pg_index.indisvalid = true` afterwards (drop and retry if an interrupted concurrent build leaves an `INVALID` index), and **never** run `VACUUM FULL` on a live production database (it takes an `ACCESS EXCLUSIVE` lock).

### Pattern 6 — Post-change verification
1. Confirm live HTTP 200 smoke checks and verify anonymous `GET /api/auth/get-session` returns `null` with `Cache-Control: no-store` and near-instant latency.
2. Check Neon endpoint states (`idle` transitions on quiet apps) and compare hourly `CU-hrs` from `consumption_history/v2/projects` over the next 2–24 hours: pinned `0.50 CU/hr` apps should drop to `~0.25 CU/hr`, and quiet apps should drop toward `<0.05 CU/hr` while keeping full `4–8 CU` burst headroom ready.
