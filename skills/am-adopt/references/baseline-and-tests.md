# Baseline and safety-net tests

## Baseline (the ratchet)

`node <am-adopt folder>/scripts/baseline.mjs record` detects the package manager and the `build`, `lint`,
`typecheck`/`type-check`/`tsc`, and `test` scripts in `package.json`, runs each one that exists, and writes
`tasks/baseline.json` with pass/fail, duration, and the last lines of output (secrets redacted). `compare`
re-runs the same commands and fails if anything that passed now fails.

Before running it, apply SKILL.md rules 1–2: read each script. If a script would reach production (migrations in
`build`, a test suite pointing at the live database, a `postbuild` that uploads), do **not** run it: record it
as "skipped: unsafe (reason)" with `baseline.mjs record --skip build` and plan a safe replacement.

Pre-existing failures are recorded, explained to the person ("this was already failing before we started"), and
later fixed as their own small steps. They never block adoption.

Non-JavaScript projects: record the equivalent commands by hand in `tasks/baseline.json`
(`{"checks":[{"name":"test","cmd":"pytest -q","status":"pass"}]}`) and use the same ratchet rule.

## Safety-net tests

Goal: describe what the app does **today** so later changes can be checked. They are *characterisation* tests:
if the app does something odd, the test asserts the odd thing (with a comment), and changing it later is a
decision, not an accident.

1. **Choose the lightest tool the stack already supports.** Prefer what is installed. If nothing is: Vitest for
   Vite apps, Vitest or `node --test` for Next.js logic, Playwright for flows through the browser. Adding a test
   tool is its own commit that changes no app code (dev dependency + config + one smoke test).
2. **Main flows first**, one test file per flow from `SPEC.md`: page loads, sign-up/sign-in on a test account,
   the core action (create/read/update), the paid path up to the payment provider's test mode.
3. **Never against production.** Tests use a local server and a development database (Neon branch, Supabase
   local or a separate dev project, SQLite file copy) and test keys (Stripe test mode). If no safe environment
   exists yet, the first tests are pure ones (no network, no database) and "make a development environment" goes
   into the plan.
4. **Production smoke checks** after a deploy are read-only: open the main pages, check status codes and that
   key text renders. Never submit forms, create accounts or pay on the live site.
5. **Snapshot what users see** for pages you will refactor (rendered HTML or screenshot) so you can prove
   nothing changed visually.

## Proving "nothing changed"

For a refactor, the evidence is: baseline compare passes, flow tests pass, snapshots identical (or differences
explained), the person tried it locally. Put that evidence in the commit message.
