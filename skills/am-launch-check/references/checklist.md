# Launch checklist

## 1. Who can see and change what (most important)

- [ ] Every Server Action, Route Handler, API route and Edge Function checks the session **and** that the record
      belongs to the caller (ownership / team membership). Test with two accounts: B cannot read, change or
      delete A's data by changing an id in the URL or request.
- [ ] Admin-only actions check a role on the server, not just a hidden button.
- [ ] Input is validated with a schema on the server (types, lengths, allowed values); uploads are size- and
      type-limited.
- [ ] Supabase: RLS enabled on every exposed table, owner policies, no `using (true)` on private data, private
      storage buckets (`am-database/references/rls.md`).
- [ ] Logins with Neon Auth (`am-stack/references/auth.md`): Neon's shared Google sign-in is the default, also
      with real users (the app's own one only if the person asked for it; don't raise it as a finding);
      the live address (and custom domain) in the production branch's trusted domains, no `*.vercel.app`;
      **Allow Localhost** off on production; private or invite-only apps check `ALLOWED_EMAILS` on every page and
      action; a custom email sender if email sign-in is used.
- [ ] Logins with self-managed Better Auth (or the app's existing system): rate limits on sign-in/sign-up, secure
      cookies, `BETTER_AUTH_URL`/trusted origins set to the real address, password reset tested.
- [ ] Rate limits on endpoints that cost money (AI calls, emails, SMS) and on public forms.

## 2. Secrets and environments

- [ ] `secret-scan.mjs --all` and `--history`: no high findings (or rotated).
- [ ] No secret behind a public prefix (`NEXT_PUBLIC_`, `VITE_`, `PUBLIC_`, `EXPO_PUBLIC_`).
- [ ] Production and Preview have their own keys; development uses low-limit keys and never the production
      database.
- [ ] Spending caps and alerts set on every paid provider (AI, email, SMS, database, host).
- [ ] `SPEC.md` → **Services and costs** is current, and the person knows, in plain words, each service's free
      limit, where usage stands today, and what they'd pay if the app grows or becomes a business (Vercel Pro for
      commercial use; Neon's paid plan before real people depend on a database whose free hours could run out).

## 3. Automatic checks

- [ ] CI runs lint, type check, tests, build, secret scan and `npm audit --omit=dev --audit-level=high` on every
      push to `main` (`ci.md`), and every run since the last check is green.
- [ ] Tests cover sign-up/sign-in, the core action, and the ownership rule above.
- [ ] No high/critical vulnerabilities in production dependencies (or each explained and planned).
- [ ] GitHub's security updates (Dependabot alerts and security updates) are on for the repo, and no security
      fix is waiting unchecked (`am-build/references/security-updates.md`).

## 4. When things go wrong

- [ ] Users never see stack traces; friendly error pages (`error.tsx`, `global-error.tsx`, `not-found.tsx` or
      the stack's equivalent) with a short reference id.
- [ ] Structured logs for important actions, without secrets, personal data, prompts or model outputs.
- [ ] Error alerts reach the person (Sentry free plan or the host's equivalent), tested with a deliberate error
      on a development copy (`npm run build && npm start` locally).
- [ ] The person knows how to roll back (Vercel → Deployments → previous → **Instant Rollback**, or their host's
      equivalent) and knows where the button is.
- [ ] Database backups: where they are, how long they're kept, and the restore path is known (Neon restore window
      / branch; Supabase paid backups or a manual export).

## 5. People's data and trust

- [ ] Privacy page that matches what the app actually collects (`privacy.md`), linked in the footer.
- [ ] Users can delete their account and data (or request it, with a real process behind it).
- [ ] Emails come from a verified domain (SPF/DKIM) if the app sends any; no one is emailed without consent.
- [ ] Cookie banner only if non-essential cookies/trackers are used (prefer cookieless analytics).
- [ ] Payment flows use the provider's hosted checkout and webhooks with signature verification.

## 6. Quality people notice

- [ ] Works on a phone (layout, tap targets, no horizontal scroll) and with a keyboard; images have alt text;
      empty, loading and error states exist (`am-ux/references/real-device-check.md`, `web-design-guidelines`).
- [ ] The look follows `DESIGN.md` (`am-design`).
- [ ] Page titles and descriptions set; a real favicon; the domain (own or `*.vercel.app`) decided.
- [ ] Security headers set (CSP at least report-only, HSTS, `X-Content-Type-Options`, `Referrer-Policy`,
      `frame-ancestors`).
- [ ] Vercel: Production branch is `main`; Preview deployments protected (Vercel Authentication) if they show
      private data; "Hobby" only if non-commercial.

## 7. Cost efficiency and surge readiness

Run with `vercel-cost-efficiency` and `neon-cost-efficiency` so steady-state bills stay low and viral spikes don't overload or run up origin costs:

- [ ] **Region colocation:** Vercel `regions` / `functionDefaultRegions`, Neon database, and Blob storage live in the same region.
- [ ] **Edge caching intact:** Public pages don't call `cookies()`/`headers()` in a shared root layout; static/metadata routes use `force-static` or 24h+ `revalidate` + on-demand `revalidateTag`/`revalidatePath` (never 30s–5m ISR timers).
- [ ] **Lean payloads & prefetch:** No base64 images inlined in HTML/JSON listings (served via CDN-cached routes instead); i18n/search payloads scoped per route; dense link menus/grids use `prefetch={false}` or intent prefetch; no self-HTTP loopbacks in server/cron code.
- [ ] **Build hygiene:** `scripts/vercel-ignore.sh` skips docs/tests-only commits; tests/scripts excluded from production build typecheck; single-branch Pro repos avoid billed canceled preview builds; ephemeral Sandbox snapshots and Blob stores are pruned.
- [ ] **Neon surge & wake discipline:** Active production endpoints use `min_cu = 0.25` and `max_cu = 4–8 CU` (`$0` idle burst headroom); migrations run at build time, never on cold start; Neon Auth / Better Auth uses `sessionDataTtl` (`1800`–`3600`) plus anonymous `GET /api/auth/get-session` fast-return (`200 null`).
- [ ] **Crons, polling & indexes:** No `*/5`–`*/15` DB-waking crons when idle (use event-driven coalesced wakes + 6h–12h backstop or aligned timestamps); browser pollers pause when `document.visibilityState === "hidden"`; hot queries have online `CONCURRENTLY` indexes and avoid TOASTed blobs on lists.

## Afterwards

Record the result at the end of `SPEC.md` ("Launch check passed on <date>"). Re-run before big releases and
after adding logins, payments, file uploads or AI features.
