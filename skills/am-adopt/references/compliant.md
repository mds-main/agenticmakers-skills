# ⑥ Compliant: the checklist

Walk it with the person, ticking what is true. Explain any unticked item in one sentence and add it to
`tasks/todo.md`. Record the result at the end of `SPEC.md` ("Agentic Makers status: Safe / Compliant, <date>").

## Level 1 — Safe

- [ ] The app as found is tagged (`am-start-<date>`) and on a private GitHub repo (or a frozen copy exists).
- [ ] No secret in the code, Git history (or rotated if one was), logs, chat or browser-visible variables.
- [ ] `.env*` ignored by Git except `.env.example` (names only); the agent is denied reading `.env` files.
- [ ] No urgent finding from the health check is open.
- [ ] Development never uses the production database or live payment keys.
- [ ] The person knows how to roll back a bad release on their host.

## Level 2 — Compliant

Everything in Level 1, plus:

- [ ] `SPEC.md` describes today's app (flows, external contracts) and `tasks/todo.md` is current.
- [ ] Tests cover the main flows and pass; `tasks/baseline.json` shows no regressions.
- [ ] Automatic checks (lint, types, tests, build) run before and on every push.
- [ ] Every server endpoint checks who is calling and what they may touch (session + ownership), and validates
      input. Supabase tables have row-level security with owner policies.
- [ ] Users never see stack traces; errors are logged as structured lines without secrets or personal data.
- [ ] Error alerts exist before real users depend on it (Sentry or the host's equivalent).
- [ ] Changes reach production one checked, approved step at a time, each watched until it is live.
- [ ] Dependencies have no known high/critical vulnerabilities in production code (or each is explained and
      planned).
- [ ] The guide's definition of done (kernel section 7) is met for every change since adoption.

Not required, ever: being on Next.js, Vercel, Neon, Supabase, Better Auth or Tokentide. If any switch would
genuinely help (cost, security, simplicity), propose it separately with the honest trade-offs.
