---
name: vercel-cost-efficiency
description: Makes Vercel and Next.js apps fast, lean and surge-scalable with zero breakage or UX degradation. Covers day-one defaults for new projects and telemetry-first audits for existing apps across Fast Origin Transfer, Fluid Compute, ISR caching, Build Minutes, crons, durable workflows, Sandbox snapshots and Blob storage. Use when building on Vercel, reducing hosting costs, fixing bandwidth or CPU waste, or preparing for sudden traffic spikes.
license: MIT
metadata:
  version: "4.5.0"
  author: Agentic Makers
  homepage: https://agenticmakers.app/en/guide/skills
---

# Vercel cost efficiency without compromises

Cut steady-state and idle hosting waste while keeping apps **faster** and **more resilient** during sudden demand spikes. Every optimization obeys four non-negotiable rules:

1. **Zero breakage** — never change external contracts, URLs, auth semantics, or user-visible behaviour.
2. **Zero UX degradation** — active users get equal or faster latency and freshness; savings come from eliminating idle waste, duplicate work, bloated payloads, and CDN cache misses.
3. **Zero regressions** — every change passes lint, typecheck, unit/integration tests, and production build before shipping, and is validated on live telemetry after deploy.
4. **Surge-scalable by default** — never "save money" by starving burst capacity; rely on CDN caching, static/on-demand revalidation, coalesced background work, and lean compute so viral traffic spikes are absorbed at the edge instead of multiplying origin bills.

## Choose your mode

| Situation | Start here | Read |
| --- | --- | --- |
| **New project** (building from scratch on Vercel + Next.js) | Bake in the **Day-one defaults** below while scaffolding and adding features | `references/patterns.md` |
| **Existing project** (reducing a live Vercel bill or high compute/transfer usage) | Run the **Telemetry-first audit loop** below; rank fixes by real dollar impact before touching code | `references/audit-playbook.md`, `references/patterns.md` |
| **Pre-launch check** (before real users or marketing spikes) | Verify caching, region colocation, build hygiene, polling, and cron fan-out | `references/patterns.md` |

If the app also uses Neon Postgres, pair this skill with `neon-cost-efficiency` so compute wakes, auth caching, and region colocation are aligned end-to-end.

## Day-one defaults (new projects)

Bake these in as each piece is introduced so costs stay near $0 at rest and scale flat under load:

1. **Colocate compute, DB, and storage:** Set `vercel.json` `regions` and Vercel project `functionDefaultRegions` to the single region closest to the database and Blob store (e.g., `fra1` or `cdg1` in EU, `iad1` in US East). Never split functions across two continents for one database.
2. **Prefer static and on-demand revalidation over short ISR:** Mark public docs, `robots`, `sitemap`, `llms.txt`, and static `.txt`/`.md` endpoints `export const dynamic = "force-static"`. For changing public pages, use long `revalidate` (e.g. `86400`) paired with `revalidateTag` / `revalidatePath` on writes — never 30s–5m ISR timers.
3. **Keep dynamic APIs out of shared public layouts:** Do not call `cookies()` or `headers()` in a root layout that wraps public marketing or content pages, or Next.js will force `Cache-Control: private, no-cache` on every route beneath it. Isolate authenticated/cookie-dependent trees in their own route group.
4. **Never inline media or giant data in HTML/RSC:** Serve covers, avatars, and thumbnails from dedicated CDN-cached routes (`public, max-age=3600, s-maxage=2592000, stale-while-revalidate=604800`), never base64 data URIs inside SSR HTML or JSON lists. Load search indices and route-scoped i18n dictionaries on demand rather than serializing them into the root layout.
5. **Control prefetch and middleware weight:** Use `prefetch={false}` (or hover/focus intent prefetch) on large nav menus, footers, and catalog grids. Keep `proxy.ts` / `middleware.ts` tiny with zero DB or heavy SDK imports; put static path rewrites in `next.config.ts` `rewrites()`.
6. **Prevent wasted builds:** Add a fail-open `scripts/vercel-ignore.sh` referenced via `"ignoreCommand": "sh scripts/vercel-ignore.sh"` (note Vercel's 256-character limit on `vercel.json` `ignoreCommand`) so docs/tests/non-web commits skip builds. On single-branch (`main`) Pro repos that don't use preview deploys, set `"git": { "deploymentEnabled": { "**": false, "main": true } }` so canceled branch builds never incur 1-minute minimums. Keep a `tsconfig.build.json` excluding tests and scripts.
7. **Zero self-HTTP loopbacks:** Server code, Route Handlers, and crons must call in-process server helpers directly instead of `fetch()`ing their own public URL (which double-bills Fluid CPU, FOT, and cold starts).
8. **Gate all client polling on visibility:** Pause background polling when `document.visibilityState === "hidden"`, refresh immediately on tab focus/visibility return, use stepped backoff, and stop hard on terminal statuses, expiration, or fatal 4xx/5xx. Never poll session endpoints for anonymous visitors.
9. **Keep crons and durable workflows idle-cheap:** Pre-flight idle checks *before* launching durable workflows (`start()`), batch workflow steps to 3–5 coarse steps (never 100+ micro-steps that trigger O(N²) replay), lazy-import heavy modules inside cron routes, and bound multi-tenant concurrency with explicit time budgets below `maxDuration`.
10. **Clean up ephemeral assets automatically:** Set `images: { unoptimized: true }` if Next.js image optimization isn't needed (or lock `remotePatterns` tightly). Automatically prune Vercel Sandbox snapshots to active + 2 rollback copies, and delete unused Blob stores.

## Telemetry-first audit loop (existing projects)

Never guess where money goes — measure first, ship in small safe slices, and prove the drop on live telemetry (`references/audit-playbook.md` has the exact CLI commands):

1. **Capture the baseline (read-only):** Run `vercel usage --breakdown daily --since 7d` (or team scope) to rank the top cost categories, plus `vercel metrics --all` (25-minute window) to capture per-route invocations, Active CPU, duration, FOT, and 5xx baseline. Inspect `vercel.json`, `next.config.*`, project settings (`functionDefaultRegions`, build machine tier), Sandbox snapshots, and Blob stores. Never print secret values or `.env` files.
2. **Rank by real dollar driver:** Attack the top 2–3 metered line items first (typically Fast Origin Transfer, Fluid Active CPU/Memory, Build CPU Minutes, Sandbox Snapshots, ISR Writes, or Workflow Steps). Skip micro-optimizations on routes costing pennies.
3. **Preserve every contract:** Before editing a route, verify every caller, cache header, auth check, and webhook/cron SLA. Keep security, error boundaries, and rollback paths intact.
4. **Ship small, tested slices:** Apply one cohesive optimization area at a time. Run the repo's full gate (`lint`, `typecheck`, `test`, `build`) locally and verify zero new warnings or regressions. Check build artifacts (`.next/prerender-manifest.json`, `.meta`/HTML/RSC payload sizes) to confirm the reduction before deploying.
5. **Apply safe platform settings yourself; deletions need approval:** Downgrading build machines (only after proving clean builds on 4-vCPU `standard`) and aligning `functionDefaultRegions` with the database are free, technical and save money: do them, then tell the person in one line (don't ask). Ask before deleting unused Sandbox snapshots (always verify the active production deployment's snapshot ID first!) or removing orphaned Blob stores.
6. **Verify live after deploy:** Confirm `READY` status, run HTTP 200 smoke checks on key routes, compare a fresh 25-minute `vercel metrics` window against the baseline (**target: 0 5xx errors**, lower FOT/CPU/duration), and confirm daily billing drops over 24–48 hours with `vercel usage`.

## References

- `references/audit-playbook.md` — exact Vercel CLI telemetry commands, bill-to-root-cause diagnostic table, platform setting checks, and post-deploy verification checklist.
- `references/patterns.md` — concrete, production-tested Next.js and Vercel patterns (caching/ISR, FOT/RSC weight, build hygiene, Fluid Compute, workflows/crons, visibility-gated polling, colocation, Sandboxes, Blob).
