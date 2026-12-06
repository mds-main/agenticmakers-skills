# Proven Vercel and Next.js cost-efficiency patterns

Every pattern below preserves 100% of app functionality, improves or maintains user latency, and scales smoothly under sudden demand spikes.

## 1. Caching, ISR, and dynamic opt-outs

- **Replace short ISR timers with 24h+ `revalidate` + on-demand revalidation:** Short intervals (`30s`, `60s`, `300s`, `3600s`) burn ISR writes and Fluid CPU continuously even when nothing changed. Set `export const revalidate = 86400` (or static generation) and call `revalidateTag(...)` / `revalidatePath(...)` inside the mutation handler when data actually changes. Users get *fresher* updates on writes and viral spikes hit the Edge cache at near-zero origin cost.
- **Force-static metadata and machine endpoints:** Add `export const dynamic = "force-static"` on `robots`, `sitemap`, `llms.txt`, `llms-full.txt`, and static `.txt`/`.md` endpoints, paired with `Cache-Control: public, max-age=3600, s-maxage=2592000, stale-while-revalidate=604800`.
- **Keep `cookies()` and `headers()` out of shared public layouts:** Calling `cookies()` or `headers()` in root `app/layout.tsx` forces every child route dynamic and causes Next.js to overwrite proxy `Cache-Control` headers with `private, no-cache`. Keep public/marketing routes in a separate static route group `(public)` and isolate session-dependent layouts in `(app)`.
- **Long CDN caching on decoded/derived media:** Thumbnails, covers, and static brand assets served from Route Handlers should return `Cache-Control: public, max-age=3600, s-maxage=2592000, stale-while-revalidate=604800` (and `ETag` or content-hashed URLs when versioned).
- **Close unused `/_next/image` endpoints:** If an app serves pre-sized static PNGs/WebPs/SVGs without needing on-the-fly resizing, set `images: { unoptimized: true }` in `next.config.ts` to eliminate Image Optimization billing and abuse surface. If you do use it, pin strict `remotePatterns`.

## 2. Fast Origin Transfer (FOT) and RSC/HTML payload weight

- **Never inline base64 images in SSR HTML or JSON lists:** Even a few 50–150 KB data URIs turn a 20 KB page or API list into a multi-megabyte FOT spike on every crawl. Store a lightweight flag (`hasCover: true`) and return a dedicated CDN-cached image URL (`/api/items/[id]/cover`).
- **Scope i18n dictionaries per route/segment:** Serializing an entire site's translation JSON into the root layout bloats every page's HTML and RSC payload (often 80–100+ KB per hit). Pass only the common nav/footer namespace in root and load feature/page namespaces inside their own layouts or route groups.
- **Keep giant search indices out of RSC props:** Do not pass multi-hundred-KB search corpora as props from a Server Component into a Client Component. Serve a CDN-cached static JSON asset or dedicated search endpoint fetched only when the user opens search.
- **Eliminate duplicate chrome in `not-found.tsx`:** A segment `not-found.tsx` inherits its parent layout. Wrapping `not-found.tsx` in `<Shell>` duplicates navigation, footer, and serialized layout data inside every prerendered page's RSC flight payload.
- **Control `<Link>` prefetching on dense navigation:** Next.js prefetches every visible `<Link>` by default. On large headers, footers, mega-menus, and catalog grids, add `prefetch={false}` or wrap links in a small `IntentPrefetchLink` that calls `router.prefetch(href)` on hover/focus/touchstart.
- **Keep `proxy.ts` / `middleware.ts` tiny:** Never import DB clients, auth SDKs with heavy transitive deps, or full content tables into middleware. Move static path rewrites (such as `.md` twin routes) into `next.config.ts` `rewrites()` so Edge/proxy bundles stay minimal.
- **Keep unauthenticated 404/bot responses tiny and DB-free:** Reject malformed or unknown public paths cleanly before querying databases or hydrating heavy layouts.

## 3. Build CPU Minutes, build machines, and deploy hygiene

- **Skip builds on non-web commits with `scripts/vercel-ignore.sh`:**
  Vercel enforces a **256-character schema limit** on `vercel.json`'s `ignoreCommand`. Always keep `vercel.json` short and put the logic in a fail-open script:

  ```json
  {
    "ignoreCommand": "sh scripts/vercel-ignore.sh"
  }
  ```

  ```sh
  #!/bin/sh
  # Exit 0 = skip build; Exit 1 = proceed with build (fail-open on any uncertainty).
  set -eu
  if [ "${VERCEL_GIT_PREVIOUS_SHA:-}" = "" ] || ! git cat-file -e "${VERCEL_GIT_PREVIOUS_SHA}^{commit}" 2>/dev/null; then
    exit 1
  fi
  # Skip only if EVERY changed file is docs, tests, or non-web packages
  if git diff --quiet "$VERCEL_GIT_PREVIOUS_SHA" HEAD -- . ':!docs/**' ':!*.md' ':!tests/**' ':!scripts/evals/**'; then
    exit 0
  fi
  exit 1
  ```

  Tailor the `:!<path>` exclusions to the repo (e.g., `:!desktop/**` or `:!electron/**` in monorepos). Never exclude migrations, `package.json`, lockfiles, `vercel.json`, or files imported by the web build.
- **Disable unneeded preview deploys on single-branch Pro repos:** When a team works directly on `main` (without preview branches), canceled branch deploys still incur Vercel's 1-minute build billing minimum. Add to `vercel.json`:

  ```json
  {
    "git": {
      "deploymentEnabled": {
        "**": false,
        "main": true
      }
    }
  }
  ```

  *(Skip this if the repo actively uses Preview deployments or a `dev` branch preview.)*
- **Exclude tests and scripts from production TypeScript checks:** Add a `tsconfig.build.json` extending `tsconfig.json` that excludes `tests/**`, `**/*.test.*`, `scripts/**`, and eval suites, and point `next.config.ts` `typescript.tsconfigPath` at it (while keeping full `tsc --noEmit` in local checks and CI).
- **Stay on fixed 4-vCPU `standard` build machines:** Enhanced/Elastic 8-vCPU machines bill **2× Build CPU Minutes**. If React Compiler slows builds or pushes memory past 4-vCPU limits, switch from whole-repo compilation to `reactCompiler: { compilationMode: "annotation" }` and annotate only hot interactive components (`"use memo"`), then downgrade the Vercel build machine to `standard`.
- **Prune `outputFileTracingIncludes` and compress traced media:** Never trace whole directories when only specific files are needed, and compress bundled audio/images so serverless functions stay small and cold-start fast.
- **Avoid generating dead cross-locale static pages:** In localized apps (`/[lang]/[slug]`), generate `generateStaticParams` only for each language's own valid slugs rather than the Cartesian product of all languages × all slugs.

## 4. Fluid Compute, crons, durable workflows, and caching

- **Eliminate self-HTTP loopbacks:** Never call `fetch("https://your-app.com/api/...")` from Server Components, Route Handlers, or crons to read your own data. Extract the logic into a shared `server-only` function and invoke it in-process. This cuts invocations, FOT, Active CPU, and tail latency in half.
- **Batch durable Workflow steps and pre-flight idle runs:**
  - Durable workflow runtimes replay history across step boundaries; 100–300 micro-steps per run create O(N²) replay latency and steep step charges. Group related fetches/mutations into **3–5 coarse, idempotent steps** per run.
  - Before calling `start(workflow)` from a cron or webhook, run a cheap read query to verify work actually exists. Zero work = zero workflow runs.
  - Move trivial, fast, idempotent single-step jobs inline rather than wrapping them in a separate durable workflow.
- **Lazy-import heavy modules in cron handlers:** If a cron handler checks an idle condition first and only occasionally invokes a large workflow or AI module, load the heavy module with `await import(...)` inside the active branch so idle invocations stay fast and light.
- **Bound multi-tenant fan-out concurrency:** Process tenant batches with a bounded worker pool (typically `4×` concurrency) and an explicit time budget (`Date.now() - startedAt < budgetMs`) well below `maxDuration`, rather than unbounded `Promise.all` (memory spikes) or purely sequential loops (long Fluid CPU wall time).
- **Cache read-mostly external metadata and expensive warm assets:** Cache Stripe prices, model catalogs, plan configs, and OG font buffers in module/cache memory with a sensible TTL (e.g., 5–60 min or 24h) plus explicit invalidation on admin updates and `{ fresh: true }` bypass on billing/checkout writes.

## 5. Visibility-gated client polling and anonymous fast-paths

- **Visibility-gated stepped backoff:** For job progress or live status polling in the browser:
  1. Pause timers immediately when `document.visibilityState === "hidden"`.
  2. Trigger a 0 ms instant refresh when `visibilitychange` returns to `"visible"` or on window `focus`.
  3. Step intervals smoothly (`2s → 4s → 8s → 15s`) while pending.
  4. Stop hard on terminal status, `expiresAt` timeout, or fatal 4xx/5xx responses.
- **Never poll auth for guests:** Do not run 30s–60s client session keepalive timers for signed-out visitors. On `GET /api/auth/get-session`, return `200 null` (`Cache-Control: no-store`) immediately at the edge/handler when no session cookie, `Authorization` header, or OAuth verifier query param is present.

## 6. Region colocation, Sandboxes, and Blob storage

- **Colocate every tier:** Match Vercel `regions`, project `functionDefaultRegions`, Neon database region, and Vercel Blob region. One extra cross-Atlantic hop adds 80–150 ms of Fluid duration to *every* sequential query.
- **Keep Sandbox snapshots pruned:** Retain only the active production deployment's snapshot plus 2 rollback snapshots per active region. Always verify the live production deployment's snapshot ID before deleting older snapshots, and audit automated pruners for region mismatches or lock/deadlock bugs. Where EU latency permits, evaluate `arn1` (Stockholm) vs `fra1` (Frankfurt) for lower Sandbox compute rates.
- **Clean up legacy and empty Blob stores:** Verify zero live database rows reference a legacy public Blob store before deleting it, and remove disconnected empty stores so storage and nightly hygiene scans don't pay for dead buckets.
