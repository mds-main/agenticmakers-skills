# Neon pricing model, working-set math, and surge scaling

## 1. Where the Neon bill actually goes

In typical web portfolios, **Compute (`CU-hrs`) accounts for 95–99% of the monthly Neon bill**. Storage (`$0.35/GB-month` root/child branches), instant-restore history/snapshots (`$0.20/GB-month`), and public network transfer (500 GB/project included on Launch) are usually a tiny fraction unless multi-gigabyte blobs or unpruned log tables accumulate. Always optimize **compute wake frequency** and **active CU level** first.

## 2. Pricing tier decision matrix (verified Nov 2026)

| Tier | Compute rate | Storage / History | Max autoscale | Scale-to-zero | Included / Key features |
| --- | --- | --- | --- | --- | --- |
| **Free** | `$0` (100 CU-hrs/mo) | 1 GB storage | 2 CU | 5 min | Up to 100 projects, prototypes & hobby apps |
| **Launch** | **$0.106 / CU-hr** | $0.35 / $0.20 GB-mo | 16 CU | 5 min (300s) | Usage-based, 100 projects, 10 branches & 500 GB transfer/project, protected branches, read replicas |
| **Scale** | **$0.222 / CU-hr (2.09×)** | $0.35 / $0.20 GB-mo | 56 CU | Custom (down to 60s) | Everything in Launch + SOC 2 / HIPAA, IP Allow & private networking, 99.95% uptime SLA, standard support |

### Launch vs Scale break-even math

Never upgrade an org from Launch to Scale just to get Scale's 60-second scale-to-zero timeout:

- Scale bills **2.09× per CU-hr** across **every project in the Neon organization**.
- For 60s scale-to-zero to merely *break even* on a single database, total billed compute hours must fall by **more than 52%** (`1 - 0.106 / 0.222 = 52.3%`).
- If **even one** active database in the org stays awake continuously (e.g., live market data, active SaaS traffic, or trading monitors), its compute bill **immediately doubles** on Scale — wiping out any 60s savings on quieter projects.
- **Compliance isolation pattern:** If a single production app genuinely requires SOC 2, HIPAA, IP Allow, private networking, or the 99.95% SLA, move **only that project** into a separate Scale organization and keep all remaining apps on Launch.

## 3. Why a database pins at `0.50 CU` (doubling your bill)

Neon autoscales continuously using:

```text
goalCU = max(cpuGoalCU, memGoalCU, lfcGoalCU)
```

- Each `1 CU` provides **4 GB RAM**; `0.25 CU` provides **1 GB RAM**.
- Neon's autoscaler scales up when memory or Local File Cache (LFC) working-set pressure crosses roughly **75% of current RAM** — about **768 MB** at `0.25 CU`.
- Once active tables + indexes + connection state exceed ~768 MB, Neon pins the endpoint at **`0.50 CU` (2× the compute rate)** even when CPU utilization is under 5%!
- **Most common hidden culprits:**
  1. **Bloated B-tree indexes** from heavy churn/deletes or redundant time-series writes (e.g., 700+ MB of dead index pages on a 5 MB live dataset).
  2. **Sequential scans** forcing full table reads into LFC because a filter/sort index is missing.
  3. **TOAST reads** pulling multi-megabyte base64/JSON/text columns into shared buffers on public list endpoints.
  4. **Hard-coded `min_cu >= 0.5`** left over from manual dashboard tweaks.

## 4. The Surge Scalability Law (`min_cu = 0.25`, `max_cu = 4–8 CU`)

Do **not** cap active production endpoints at `max_cu = 1` or `max_cu = 2` to "save money":

1. **Unused `max_cu` headroom costs $0.00.** Neon bills only the actual active `CU` consumed per second. At idle or steady low traffic, `0.25–8 CU` costs the exact same as `0.25–1 CU`.
2. **Same connection limit overhead:** Neon caps Postgres `max_connections` by `min(max_cu, 8 * min_cu)`. When `min_cu = 0.25`, `8 * min_cu = 2.0`, so `max_connections` (~901) and baseline Postgres memory overhead are **identical** whether `max_cu` is `2`, `4`, or `8`!
3. **Instant burst protection:** Giving active production databases `max_cu = 4–8 CU` provides **16–32 GB RAM and 4–8 vCPU** on demand if a launch, webhook burst, or viral link hits — then automatically scales right back to `0.25 CU` and suspends to `0 CU` once traffic subsides.

### Recommended endpoint sizing policy

| Endpoint role | `min_cu` | `max_cu` | Scale-to-zero | Why |
| --- | ---: | ---: | --- | --- |
| **Active production primary** | `0.25` | **`8`** (or `4` for small control-plane DBs) | `300s` (Launch default) | Lowest idle/steady cost + 16–32 GB RAM instant surge ceiling for $0 extra at rest |
| **Multi-tenant silo / lightweight prod DB** | `0.25` | `1`–`4` | `300s` | Scales horizontally per tenant while bounding per-silo blast radius |
| **Read replica / dev / preview branch** | `0.25` | `1`–`2` | `300s` | Prevents runaway test/analytics queries from scaling high |
| **Archived project or temporary backup branch** | `0.25` | `1`–`2` | `300s` | Should stay `idle` (0 CU-hrs); delete temporary backup branches once no longer needed |
