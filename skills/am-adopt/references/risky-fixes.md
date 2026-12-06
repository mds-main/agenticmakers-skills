# Fixes that must change behaviour, data changes and key rotation

## The rule

A fix that changes what someone experiences (even an attacker) is a class C change:

1. **Name it** in plain words: what is wrong, what will change, who could notice.
2. **Get approval** for that specific change.
3. **Write the legitimate-use test first**: the real user/flow that must keep working.
4. **Ship it alone**, observe-first when possible, with the way back stated.
5. **Watch** after release; roll back at the first sign of a legitimate user being blocked.

## Common cases

**An endpoint anyone can call that reads or changes private data**
- Add the session check and the ownership check (the record belongs to the signed-in user or their team).
- First list every legitimate caller (the app's own pages, mobile app, webhooks, cron jobs, other services).
  Webhooks authenticate with a signature, not a session; cron jobs with a secret header. Do not break them.
- Test: the owner can still do it; another user gets 403/404; a logged-out visitor gets 401.

**Supabase tables without row-level security** (see `am-database/references/rls.md`)
- Enabling RLS with no policies blocks everything the browser does with the publishable key. So: write the
  policies first, test them against a development copy (or a branch), then enable RLS table by table, starting
  with the most sensitive, at a quiet time, ready to disable it on that table in seconds if a flow breaks.

**Security headers (CSP)**
- Start with `Content-Security-Policy-Report-Only`, collect reports for a while, then enforce. Embeds,
  analytics and payment widgets are the usual breakages.

**Rate limits**
- Start in log-only mode (count and log what would be blocked), set limits well above legitimate peaks, never
  rate-limit webhooks from known providers by IP.

**Leaked or exposed keys**
- API keys of providers (Stripe, OpenAI, Tokentide, Resend…): the person creates a new key on the provider's site
  (only they can) and pastes it into the `add-key.mjs` window, which saves it in `.env.local` and on the host
  (kernel section 3); you redeploy and verify, **then** the person revokes the old key. Explain urgency: leaked keys can be used by anyone, now.
- Session/auth secrets (`BETTER_AUTH_SECRET`, `NEXTAUTH_SECRET`, JWT secrets): rotating them signs everyone out.
  Tell the person before; pick a quiet time.
- Encryption keys (data encrypted at rest with an app key): **never rotate without a re-encryption plan**, or
  the data becomes unreadable.
- Database passwords: rotate in the provider, update the host variables, redeploy; expect a few seconds of
  errors.
- Never rewrite Git history to remove a secret. Rotation makes the old value worthless; history rewrites break
  every other copy of the repo.

## Data changes (schema or content)

1. **Verify a way back exists** before touching data: a backup or point-in-time restore you know how to use
   (Neon: branch from the current state; Supabase: paid plans have backups — on the free plan, take a dump with
   the person's approval first). Test restoring into a development copy if the data matters.
2. **Expand → migrate → contract**, each its own release:
   - Expand: add the new column/table, nullable, without removing anything. Code writes to both if needed.
   - Migrate: backfill in small batches, verify counts.
   - Contract: only after everything reads the new shape and the person agrees, remove the old one.
3. Never run migrations from your machine against production. Migrations run through the app's existing
   deployment process; if it has none, you add that step (`am-database`) instead of handing SQL to the person.
4. Never `DROP`, `TRUNCATE`, `DELETE` without a `WHERE`, or `db push --accept-data-loss`/`migrate reset`
   against anything but a disposable database.
