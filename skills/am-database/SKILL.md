---
name: am-database
description: Chooses, connects and secures the database for an Agentic Makers app. Neon by default (with surge-ready cost-efficient defaults), Supabase when already used or requested, both via Vercel with dev data kept apart from production, row-level security on Supabase, known backup restores and safe expand-migrate-contract changes. Use when a plan needs stored data, someone mentions Neon, Supabase, Postgres, tables, migrations or backups, or to check an existing database.
license: MIT
metadata:
  version: "4.4.1"
  author: Agentic Makers
  homepage: https://agenticmakers.app/en/learn/neon-or-supabase
---

# Databases: Neon by default, Supabase supported

First ask whether the app needs one at all: if nothing has to be remembered between visits, it doesn't (the
kernel's section 2: each app gets only what it needs).

## Choosing (your call: kernel rule 13)

Which database is a technical choice: decide it from this table without asking, and tell the person only what
changes for them ("your data is kept safely online; the free plan is plenty for now"). It becomes theirs only if
they ask for a specific one, or if it changes what they pay.

| Situation | Use | Why |
| --- | --- | --- |
| New app, no preference | **Neon** | The guide's default: plain Postgres, free plan, a separate free test database for their computer and Previews, fits the guide's server-only pattern, and brings Sign in with Google (Neon Auth) with no Google Cloud setup |
| The project already uses Supabase | **Supabase** | Never move a working database for compliance; harden it instead |
| The person asks for Supabase, or needs what it bundles (file storage, realtime updates, its dashboard) | **Supabase** | A good choice too; explain the one extra rule: row-level security on every table |
| The project already uses another database (Firebase, MongoDB, MySQL, SQLite…) | **Keep it** | Adoption keeps the stack (`am-adopt`); a move is only an optional proposal with honest trade-offs |

Both are Postgres, so what they learn transfers. Never switch providers as part of making an app compliant.

## Rules for every database

1. **Server only for new apps**: the database is reached from Route Handlers, Server Actions or server code,
   after checking the session and ownership and validating input (kernel 4.1). Parameterized queries only.
2. **Development never touches production data**: Neon's separate test database (for their computer and Previews);
   a separate Supabase project (or the Supabase CLI's local stack) for development and Previews.
3. **Connection details are never copied through chat**: they arrive through the Vercel integration and
   `npx vercel env pull .env.local` (development values only), or the person pastes them into the `add-key.mjs`
   window (`am-first-steps/references/keys.md`).
4. **Ownership on every query**: every read and write is limited to what the signed-in user may touch.
5. **Schema changes are migrations**, committed, tried on the test database first; production gets them
   through the deployment, never by hand from your machine.
   Destructive changes follow expand → migrate → contract with a tested way back
   (`am-adopt/references/risky-fixes.md`).
6. **Backups**: know where they are before real data arrives (see each provider below), and say it plainly.

## Neon (default)

Use the `neon-postgres` skill for SQL/branching mechanics and `neon-cost-efficiency` for lean compute and surge
scalability. Setup is yours, by command, once the folder is linked to Vercel (kernel rule 5), with **two free
databases** so real data and test data never mix (`references/neon.md` → Connect):

1. Neon's terms, the first time on their Vercel account: one explicit question with the link
   (https://neon.com/terms-of-service), wait for their "I accept", then `npx vercel integration accept-terms neon --yes`.
2. Real data: `npx vercel integration add neon --plan free_v3 -m region=<fra1|iad1|lhr1|…> -m auth=true -e production --name <project>-db --no-env-pull`.
3. Test data, for their computer and Previews: the same with `-e development -e preview --name <project>-dev`
   (it pulls the development values into `.env.local`); then `check-env.mjs`.

Region next to Vercel functions and their users (Neon Auth needs AWS; `auth=false` only for apps without
accounts, `am-stack/references/auth.md`). Say the costs once: free to start; a month that uses up the free compute
pauses that database until the next month, so before real users, Neon's paid plan (by use, no minimum, billed on
the Vercel invoice) with their OK. The `lib/db.ts` pattern and surge-ready defaults (`0.25–8 CU`, build-time
migrations, auth caching, wake discipline): `references/neon.md`.

## Supabase

Install Supabase's own skills just in time (once, globally, explaining the command first):

`npx skills add supabase/agent-skills --skill supabase --skill supabase-postgres-best-practices -g -a <agent> --copy -y`

Then follow `references/supabase.md`:

- **New app on Supabase** (the guide's stack): connect it by command (`npx vercel integration add supabase --plan free
  -m region=<fra1|…>`), use it from the server; logins are self-managed **Better Auth** storing its tables in
  the same Postgres (Neon Auth needs Neon; Google sign-in then needs the app's own Google credentials,
  `am-stack/references/auth.md`); still enable row-level security on every table in the exposed schema with no
  public policies, so Supabase's automatic API cannot read or write anything with the public key.
- **Existing app on Supabase** (often from Lovable or Bolt: the browser talks to Supabase directly with
  Supabase Auth): **keep that architecture and Supabase Auth**. The publishable/anon key is public by design.
  Protection is row-level security with policies tied to `auth.uid()`; secret/service-role keys only on the
  server. Follow `references/rls.md` and `am-adopt`'s risky-fix rule when enabling RLS on a live app.
- Free-plan facts to tell them once: projects pause after a period without activity (restorable from the
  dashboard), and the free plan has no automatic backups — take a manual export before risky changes; daily
  backups come with the paid plan.

## Teaching moments

- First table: "a table is like a spreadsheet tab with strict columns".
- First migration: "a written, reviewable recipe for changing the tables, so every copy of the database changes
  the same way".
- First RLS policy (Supabase): "a rule the database itself enforces: each person only sees their own rows, even
  if someone calls the database directly".
