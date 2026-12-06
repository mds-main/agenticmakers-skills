# Supabase in Agentic Makers apps

Use Supabase's own skills (`supabase`, `supabase-postgres-best-practices`) for product details; this file is the
Agentic Makers policy on top.

## Keys, in plain words

| Key | Where it may live | Notes |
| --- | --- | --- |
| Project URL | Anywhere | Public |
| Publishable key (`sb_publishable_…`) or legacy `anon` key | Browser code and public variables allowed | Public by design: it only grants what row-level security allows |
| Secret key (`sb_secret_…`) or legacy `service_role` key | Server only, host secret variables, `.env.local` | Bypasses row-level security: full access to all data. Never with `NEXT_PUBLIC_`/`VITE_`, never in the browser, never in Git |
| Database password / connection string | Server only | Full access |

The secret scan flags `sb_secret_` keys and `service_role` JWTs.

## New app (guide stack: Next.js on Vercel)

1. You connect Supabase by command, with the folder linked to Vercel:
   `npx vercel integration add supabase --plan free -m region=<fra1|…>` (if Vercel needs their acceptance of
   Supabase's terms, it says so: ask, then open the page it gives). The integration adds the connection
   variables; list their names with `npx vercel env ls` and pull development values with
   `npx vercel env pull .env.local`. If the integration isn't available in their account, they sign up on
   https://supabase.com; you sign the Supabase CLI in (`npx supabase login`: they approve the page), create the
   projects and set the variables yourself, piping secret values into `npx vercel env add … --sensitive` and
   `.env.local` without printing them (`am-first-steps/references/keys.md`).
2. **Separate development**: a second Supabase project for development (free plan allows two active projects), or
   the Supabase CLI's local stack if Docker is available. Production data is never used locally.
3. **Access from the server only**: use the Postgres connection string with `@neondatabase/serverless`-style
   parameterized queries, a query builder (Drizzle), or `@supabase/supabase-js` created on the server with the
   secret key. Do not expose the auto-generated API to the browser in new apps.
4. **Logins: self-managed Better Auth**, storing its tables in this Postgres (Neon Auth, the guide's default,
   needs Neon). One login system to teach. Its Google sign-in needs the app's own Google credentials from the
   start (`am-stack/references/auth.md`).
5. **Row-level security anyway**: enable RLS on every table in `public` (and any exposed schema), with no policies
   for `anon`/`authenticated`, so the public API cannot read or write. Server code using the secret key or the
   database connection is unaffected.
6. Migrations with the Supabase CLI (`supabase migration new`, files in `supabase/migrations/`) or Drizzle; applied
   to development first.

## Existing app (often Lovable/Bolt/Vite)

- Keep: browser → Supabase with the publishable key, Supabase Auth, Edge Functions. That's the app's design.
- Health check: every table has RLS enabled; policies use `auth.uid()` for ownership; no `using (true)` on
  private data; storage buckets private unless meant to be public; no secret key in the frontend; Edge Functions
  verify the user's JWT and validate input; auth settings (email confirmation, allowed redirect URLs) sensible.
- Fixes follow `rls.md` and `am-adopt/references/risky-fixes.md` (policies first, test on development, enable
  table by table, ready to roll back).

## Plans and backups (tell them once, honestly)

- Free projects pause after a period of inactivity; they can be restored from the dashboard. Pausing doesn't
  delete data, but a paused app is down.
- The free plan has no automatic backups. Before risky changes, take a manual export (`supabase db dump` with the
  person's approval, or the dashboard). Paid plans include daily backups; point-in-time recovery is an add-on.
- Check current limits on https://supabase.com/pricing before quoting numbers.

## Never

- `supabase db reset` or `db push` against the linked production project.
- Disabling RLS "to make it work".
- Using the secret key in client code to work around a policy.
