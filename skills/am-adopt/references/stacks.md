# Stack notes

The method does not depend on the stack. These notes cover what usually surprises people.

## Vite + React + Supabase (Lovable, Bolt, many AI builders)

- The browser talks to Supabase directly using the **publishable (anon) key**. That is the intended design; the
  key is public. Security comes from **row-level security** and Supabase Auth. Do not report the publishable key
  as a leak; do report any *secret / service_role* key in browser code or `VITE_` variables (urgent).
- Lovable syncs `main` with GitHub in both directions: every push to `main` changes the app in Lovable too.
  `git pull` before each step, and tell the person so they don't edit the same thing in Lovable meanwhile.
- Edge Functions (`supabase/functions/`) are server code: check auth and validate input there like any endpoint.
- Migrations live in `supabase/migrations/`. Never run `supabase db reset` or `db push` against the linked
  production project.
- Hosting is often the builder's own or Netlify/Vercel. Test locally against a development Supabase project and
  keep steps smaller.

## Next.js (v0, create-next-app, freelancers)

- Closest to the guide's stack. Server Actions and Route Handlers are public endpoints (kernel 4.1).
- Check for `NEXT_PUBLIC_` secrets, missing `error.tsx`/`not-found.tsx`, data fetched in client components with
  secret keys.
- Pages Router apps stay Pages Router; migrating to App Router is an optional, large proposal, never adoption.

## Replit

- Code, hosting and secrets are coupled to the Repl. Export to GitHub (Replit's Git pane) to work locally; the
  live app stays on Replit until the person decides otherwise. Secrets live in Replit's Secrets tool: the person
  copies names, never values, to you.

## Other hosts (Netlify, Render, Railway, Fly.io, Cloudflare, a VPS)

- Keep the host. Map the guide's ideas: Instant
  Rollback → the host's rollback or redeploying the previous commit; environment variables → the host's settings
  (the person enters values).
- A VPS deployed by hand: document the current deploy steps in `SPEC.md` before changing anything; automate
  later as its own step.

## Monorepos

- Adopt one app at a time. Respect the workspace tool (pnpm/turbo/nx); run commands with its filters; never
  restructure the repo.

## Non-JavaScript apps (Python, PHP, Ruby, Go…)

- Same six steps; record the baseline commands by hand (see `baseline-and-tests.md`). Use the ecosystem's
  tools (`pytest`, `phpunit`…). The guide's Next.js-specific rules (error file names, PWA) don't apply; the
  principles do.

## Build already broken

- Record it in the baseline. The first step of ⑤ is "make the build pass again" — smallest change, no
  refactor, explained. Until then, never deploy.

## Mobile apps (React Native / Expo / Flutter)

- Adoptable with the same protocol, but store releases are outside the guide's scope (`am-stack/references/pwa.md`). Work on the
  code and its backend; the person publishes to stores with the store's own tools.
