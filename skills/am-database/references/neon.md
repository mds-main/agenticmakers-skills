# Neon with Next.js on Vercel

## Connect (you, by command; ~2 minutes; the person only says "I accept")

Two free databases, so real data and test data never mix: one for the live app, one for their computer and for
Previews. The folder is linked to Vercel first (`am-first-steps/references/accounts.md`).

1. **Neon's terms, the first time on their Vercel account.** One explicit question with the link, then wait for
   their "I accept": "To create your free database, Neon's terms need your OK: https://neon.com/terms-of-service.
   Do you accept them?" Then `npx vercel integration accept-terms neon --yes`. If the tool still refuses, follow
   `am-first-steps` → "Never stuck on a manual step"; never send them through Vercel's Storage pages.
2. **Real data (the live app):**
   `npx vercel integration add neon --plan free_v3 -m region=fra1 -m auth=true -e production --name <project>-db --no-env-pull`
3. **Test data (their computer and Previews):**
   `npx vercel integration add neon --plan free_v3 -m region=fra1 -m auth=true -e development -e preview --name <project>-dev`
   It pulls the development values into `.env.local`.
   - Region: close to their users and the same as the app's functions (`fra1` Frankfurt, `lhr1` London, `iad1`
     Washington D.C., `pdx1` Oregon, `sin1` Singapore, `syd1` Sydney, `gru1` São Paulo); Neon Auth runs only on
     AWS. `auth=true` (the default) when the app has accounts: each database gets its own sign-in setup and user
     list, so test accounts never mix with real ones (`am-stack/references/auth.md`); `auth=false` otherwise.
4. **Check names, never values**: `npx vercel env ls` (each name in the right environments) and
   `node <am-first-steps>/scripts/check-env.mjs`. Never print `.env.local`.
5. **Costs, said once** (`am-first-steps/references/accounts.md`): free to start; if a month's free compute hours
   run out, that database pauses until the next month, so before real people depend on it, Neon's paid plan (by
   use, no minimum, on the Vercel invoice) with their OK.
6. Everything else in Neon (Auth, trusted domains, branches, compute settings) is yours too, with the Neon CLI
   below. The console is only for the person to look at something: `npx vercel integration open neon` opens it
   already signed in.

**A database already connected everywhere** (one database for Development, Preview and Production, as older setups
did): find it with `npx vercel integration list`, then `npx vercel integration resource disconnect <name> --yes`,
`npx vercel integration resource connect <name> -e production --yes`, and step 3 for the test database. Say it in
one line ("I'm giving your computer its own test database, so trying things never touches your real data").

## The Neon CLI (for what Vercel's CLI can't reach)

Auth settings, trusted domains, sign-in providers, branches and compute limits are Neon commands, not console
clicks. Get access once per computer, then do all of it yourself:

1. **Already connected?** `npx neon@latest me --profile agentic-makers` names the account: go to step 3.
2. **Access, once.**
   - Databases created through Vercel (the default here): Neon's own sign-in doesn't cover them, so the CLI needs
     an API key. Open the console with `npx vercel integration open neon`, and say: "Click your initials at the top
     right → **Account settings** → **API keys**, create a key named `agentic-makers`, then copy it." Then the
     window: `node <am-first-steps>/scripts/add-key.mjs NEON_API_KEY --neon-profile agentic-makers --starts-with
     napi_ --prompt "<one line in their language>"`. It goes to the Neon CLI's own store as that profile, never
     into the project, the chat or Vercel.
   - A Neon account of their own: `npx neon@latest login --profile agentic-makers` opens Neon's page; they click
     **Authorize**.
3. **Use it**: add `--profile agentic-makers` to every command. Find the project id with
   `npx neon@latest projects list --profile agentic-makers -o json` (the Neon project is named like the Vercel
   database: `<project>-db` for the live one, `<project>-dev` for the test one).

## Code pattern

```ts
// lib/db.ts — server only
import "server-only";
import { neon } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");
export const sql = neon(url);
```

- Use tagged templates (`sql\`select * from notes where owner_id = ${userId}\``): values are parameters, never
  string concatenation.
- Every query that reads user data filters by the signed-in user's id (from the Neon Auth session,
  `auth.getSession()`), never by an id that came from the browser alone.
- Migrations: plain SQL files in `db/migrations/NNNN_name.sql` applied in order by a small script, or Drizzle Kit
  if the project uses it; applied to the test database first, to production by the deployment process or the
  person, never casually from your machine.

## Branches and recovery

- The test database (step 3) is for their computer and Previews; the real one only for the live app.
- Neon keeps a restore window (point-in-time restore) whose length depends on the plan; before a risky change,
  you create a branch from production as a snapshot: `npx neon@latest branches create --name snapshot-<date>
  --project-id <id> --profile agentic-makers` (the `neon-postgres` skill has the details).
- Scale-to-zero: the first query after idle time can take a moment; that's normal, not an error.

## Cost efficiency and surge readiness

Follow `neon-cost-efficiency` so compute (`CU-hrs`) stays tiny when quiet and scales effortlessly under sudden demand spikes:

- **Autoscaling ceilings (`0.25–8 CU`):** Keep `min_cu = 0.25` for lean steady-state billing and set `max_cu = 4–8 CU` on active production endpoints — unused ceiling headroom costs `$0.00` and absorbs viral spikes automatically. Cap dev, preview, read-only, and archived branches at `0.25–1` or `0.25–2 CU`.
- **Region colocation:** Match the Neon region to Vercel `regions` / `functionDefaultRegions` (e.g., Frankfurt `aws-eu-central-1` ↔ `fra1`).
- **Build-time migrations only:** Apply migrations once per deploy during production builds (`next build && npm run db:deploy`), never inside `instrumentation.ts` or cold-start hooks where bots and 404s would wake Neon for 5 minutes each.
- **Auth wake hygiene:** Set `sessionDataTtl` to 30–60 minutes (`1800`–`3600`) and fast-return `200 null` (`Cache-Control: no-store`) on anonymous `GET /api/auth/get-session` requests that carry no session cookie, `Authorization` header, or OAuth verifier param.
- **Cron & polling discipline:** On Neon Launch every wake bills at least 5 minutes (`*/15` = 96 wakes/day). Prefer event-driven coalesced wakes with a 6h–12h cron backstop (or align infrequent crons to shared minutes like `:00` / `:30`), and pause browser pollers when `document.visibilityState === "hidden"`.
- **Working set, TOAST & online maintenance:** Skip persisting unchanged time-series rows, batch mutations with bulk `unnest()`, avoid `SELECT` of large TOASTed blobs on list/public queries, and use only `CREATE INDEX CONCURRENTLY`, `REINDEX INDEX CONCURRENTLY`, and `VACUUM ANALYZE` in production (never blocking `VACUUM FULL`).
