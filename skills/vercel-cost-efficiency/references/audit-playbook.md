# Vercel cost audit playbook

Run this read-only diagnostic sequence before editing code on an existing project. Never inspect `.env*` secret values or run `env`/`printenv`.

## 1. Measure real spend and live telemetry

Explain each command in one plain sentence before running it. Replace `<scope>` / `<project>` as needed.

```bash
# Daily metered spend breakdown over the last 7 days (top cost categories)
vercel usage --breakdown daily --since 7d

# Live 25-minute team or project telemetry (invocations, Active CPU, duration, FOT, 5xx)
vercel metrics --all
vercel metrics --project <project>

# Inventory ephemeral compute and storage assets
vercel sandbox snapshots ls
vercel blob list
```

Record the pre-change baseline numbers (daily spend by category, top routes by FOT, Active CPU, duration, invocations, and current 5xx count) so you can prove the win after deployment.

## 2. Inspect repo and project configuration (read-only)

Check these five files and settings before touching code:

1. **`vercel.json`:** Look for frequent crons (`* * * * *`, `*/5`, `*/15`), multi-region `regions` arrays, missing `ignoreCommand`, or missing `git.deploymentEnabled` on single-branch repos.
2. **`next.config.*`:** Check `images` (`unoptimized` vs open `remotePatterns`), `reactCompiler` (full-repo compilation can force 8-vCPU Enhanced builds), `outputFileTracingIncludes` (large static assets copied into serverless bundles), and `rewrites`.
3. **`proxy.ts` / `middleware.ts`:** Check bundle size and imports. Middleware should never import DB drivers, ORM clients, or large localization dictionaries.
4. **Root `app/layout.tsx` & `app/not-found.tsx`:** Check for `cookies()`/`headers()` forcing every public page dynamic, full-site i18n JSON serialized into client context, large search indices passed as RSC props, or duplicated `<Shell>` chrome in `not-found.tsx`.
5. **Vercel Project Settings (via CLI or API, asking before any write):**
   - `resourceConfig.functionDefaultRegions` — does it match `vercel.json` and the database/Blob region?
   - Build machine tier — is the project paying 2× Build CPU Minutes on an 8-vCPU Enhanced/Elastic machine when a fixed 4-vCPU `standard` machine builds cleanly?
   - Unused or legacy Blob stores and stale Sandbox snapshots in inactive regions.

## 3. Map bill categories to root causes

| Vercel billing line | Common root causes | First fixes to check (`references/patterns.md`) |
| --- | --- | --- |
| **Fast Origin Transfer (FOT)** | Base64 images in SSR HTML/JSON; full-site i18n JSON in root layout; huge search index in RSC props; uncached dynamic pages (`cookies()` in root layout); aggressive `<Link>` prefetching; self-HTTP calls | Dedicated CDN-cached media routes; route-scoped i18n; on-demand search data; static/24h ISR + `revalidateTag`; `prefetch={false}` or intent prefetch; in-process helpers |
| **Fluid Active CPU & Provisioned Memory** | Frequent crons scanning idle tenants; self-HTTP loopbacks; synchronous/unbounded fan-out; heavy middleware; guest auth/status polling; expensive uncached SSR/OG routes | Coalesced/event-driven wakes + idle pre-flights; direct in-process calls; bounded concurrency (`4×`); light middleware; anonymous auth fast-return + visibility-gated polling; warm module/memory caches |
| **ISR Reads / Writes** | Short `revalidate` (`30`, `60`, `300`, `3600`) on marketing, catalog, or docs pages; bots crawling dynamic localized variants | Raise `revalidate` to `86400`+ with on-demand `revalidateTag`/`revalidatePath` on writes; `force-static` for `.txt`/`robots`/`sitemap`/`llms.txt`; prune cross-locale 404 prerenders |
| **Build Minutes / Build CPU** | Canceled preview builds billing 1-min minimums; builds triggered by docs/test/desktop-only commits; full-repo `reactCompiler` forcing 8-vCPU Enhanced machines; typechecking test/eval files during production build | `git.deploymentEnabled` (`main: true`, `**: false` on single-branch Pro repos); `scripts/vercel-ignore.sh`; `tsconfig.build.json`; annotation-scoped `reactCompiler` + 4-vCPU `standard` build machine |
| **Durable Workflow Steps** | Looping 100+ micro-steps per workflow run (causes O(N²) history replay); spawning workflows on idle crons before checking if work exists | Batch into 3–5 coarse steps; run cheap DB/cache pre-flight before `start()`; move trivial idempotent jobs inline |
| **Sandbox CPU / Memory / Snapshots** | Accumulating snapshots across deploys or abandoned regions; snapshot pruner bugs/deadlocks; idle VM leaks; higher-rate region (`fra1` vs `arn1` in EU) | Verify active prod deployment's snapshot ID first, delete dead snapshots keeping active + 2 rollback copies; fix pruner & idle VM cleanup; evaluate lower-rate EU region |
| **Blob Storage & Ops** | Unreferenced legacy public stores; dual-store nightly scans; uncompressed large traced fixtures | Verify zero active DB references before deleting legacy stores; remove empty orphan stores; compress static audio/media |

## 4. Safe execution and verification gate

1. **Before each deploy:**
   - Run the project's full validation suite locally (`lint`, `typecheck`, `test`, `build`).
   - Measure local build output wins where relevant: compare `.next/prerender-manifest.json` size, generated page count, static HTML/RSC byte size, and middleware chunk size before vs after.
   - Verify `.vercelignore` / `scripts/vercel-ignore.sh` fails open (exit `1` = build when unsure, exit `0` = skip only when provably non-web).
2. **Immediately after deploy (`READY`):**
   - Smoke-test key public and authenticated endpoints (`HTTP 200`, expected `Cache-Control`, expected payload size).
   - Never delete a Sandbox snapshot or Blob store until you have confirmed the active live deployment does not reference it.
3. **25 minutes after deploy:**
   - Re-run `vercel metrics --project <project>` (or `--all`) and verify **0 new 5xx errors** plus lower per-route FOT, Active CPU, and duration.
4. **24–48 hours after deploy:**
   - Re-run `vercel usage --breakdown daily --since 7d` to confirm the daily metered infrastructure drop on actual billing.
