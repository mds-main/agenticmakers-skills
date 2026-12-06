---
name: am-launch-check
description: The Agentic Makers launch check, a calm review before real users, payments or big releases. Covers ownership checks, row-level security, secrets, automatic CI checks, Dependabot security updates, error alerts, backups, privacy and deletion, spending caps, cost efficiency, surge readiness and rollback. Writes tasks/launch-check.md with traffic lights and fixes each gap cleanly. Use before going live or when asked if an app is secure or production-ready.
license: MIT
metadata:
  version: "4.4.1"
  author: Agentic Makers
  homepage: https://agenticmakers.app/en/quality
---

# Launch check

Before real people trust the app with their data or money, walk this list with the person. Use
`security-and-hardening` for the code review itself, and `vercel-cost-efficiency` / `neon-cost-efficiency` for
hosting and database efficiency under traffic spikes; this skill makes sure nothing around it is missed.

## How to run it

1. Explain in two sentences: "Before real people use it, we check the things that matter most: that nobody can
   see or change what isn't theirs, that secrets stay secret, and that if something goes wrong we'll know and can
   undo it. It takes about 20–40 minutes; I'll fix what's missing one small step at a time."
2. Go through `references/checklist.md`. For each item: 🟢 done, 🟡 acceptable for now (say why), 🔴 must fix
   before launch. Read code and settings; never read secret values (`check-env.mjs`, `npx vercel env ls`).
   Explain each light in plain words (what could happen to their users), not in tech terms.
3. Write `tasks/launch-check.md` (in their language) with the lights, then present the 🔴 items first.
4. Fix each 🔴 as its own checked commit, pushed alone (`am-build`; for adopted apps, `am-adopt` rules). Re-check.
5. Launch only when no 🔴 is left and the person says so.

## Bundled

- `references/checklist.md` — the full list, grouped.
- `references/ci.md` — a ready GitHub Actions workflow (lint, types, tests, build, secret scan, audit) and how to
  make it required.
- `references/privacy.md` — the minimum privacy page, data inventory and account-deletion flow for small apps.
- The secret scan and env check live in `am-first-steps/scripts/`.
