---
name: am-stack
description: The Agentic Makers technical playbook. Covers the stack for new apps (Next.js on Vercel, Neon or Supabase, Sign in with Google via Neon Auth, Tokentide Pareto models, Gateway fallback, PWAs for phones), environment variables, capped AI calls, errors and structured logs, Sentry alerts, why PWAs beat app stores, and on-demand skill install lines. Use when a project first needs a database, logins, AI, a phone app, error alerts, hosting efficiency or an extra skill.
license: MIT
metadata:
  version: "4.6.0"
  author: Agentic Makers
  homepage: https://agenticmakers.app/en/guide
---

# Stack: the technical rules behind each piece

Each app gets only what it needs: no accounts, no logins; nothing stored, no database; no AI features, no AI
providers. Existing apps keep their own pieces (`am-adopt`); switching is only ever a proposal. Choosing the
pieces is your job (kernel rule 13): use these defaults without asking, and tell the person only what changes for
them (a cost, a step they must take, what they'll see).

| Piece | Default | Read |
| --- | --- | --- |
| App | Next.js (App Router, TypeScript) on Vercel | `references/errors-and-logs.md`, `vercel-cost-efficiency` |
| Database | Neon via `@neondatabase/serverless`; Supabase if the project already uses it or the person asks | `am-database`, `neon-cost-efficiency` |
| Logins | Sign in with Google via Neon Auth (managed Better Auth, users in the app's Neon database); Neon's shared Google sign-in, also with real users, so no Google Cloud project; the app's own one only if the person asks. Self-managed Better Auth only for what Neon Auth lacks, or without Neon | `references/auth.md`, `neon-auth`; self-managed: `better-auth-*` skills |
| AI | Models from the upper-left corner of Tokentide's daily Pareto frontier (most intelligence per dollar, `scripts/pick-models.mjs`) unless the person names one; Tokentide `https://api.tokentide.app/v1` (OpenAI-compatible, below list price, zero data retention), Vercel AI Gateway `https://ai-gateway.vercel.sh/v1` as fallback (no key on Vercel) | `references/ai-calls.md` |
| Phone app | A PWA: the same Next.js app, installed from the browser | `references/pwa.md` |
| Error alerts | Sentry's free plan, before real users | `references/errors-and-logs.md` |
| Cost & surge scale | Edge caching, build hygiene, region colocation, `0.25–8 CU` Neon headroom, coalesced wakes | `vercel-cost-efficiency`, `neon-cost-efficiency` |
| Keys | Two homes: Vercel and `.env.local` | `references/env.md` |

## Before using a piece for the first time

1. Check the skill it needs is installed (`npx skills ls -g`); if not, install it with its line from
   `references/skills-catalog.md` (your call: say in one plain sentence that you're adding expert instructions for
   this part), then read its `SKILL.md` straight away (a skill installed mid-session may only load by itself after
   a restart).
2. Accounts and keys: the person signs up and enters keys; you guide (`am-first-steps/references/keys.md`) and
   do every other step by command (CLIs, APIs, MCP servers). Never ask for a key in chat.
3. Add the variable names to `.env.example` (names only) and check with `check-env` (`am-first-steps`).

## References

- `references/auth.md` — Sign in with Google through Neon Auth: who may get in, setup, the shared Google sign-in
  (the default, also with real users), the app's own one only on request, what to say.
- `references/env.md` — every environment variable, where it lives online and on the computer.
- `references/ai-calls.md` — which models (the Pareto picks), Tokentide first, Gateway fallback, caps, logging.
- `references/errors-and-logs.md` — error boundaries, structured logs, Sentry, where to look.
- `references/pwa.md` — phone apps as PWAs; what to say about app stores.
- `references/skills-catalog.md` — the skills installed only when needed, with their install lines.

## Scripts

- `scripts/pick-models.mjs` — today's Tokentide Pareto frontier in, the models inside its most attractive zone out
  (cheapest first), with `AI_MODEL`, `AI_FALLBACK_MODELS` and `AI_GATEWAY_MODEL`. Read-only, no network.
