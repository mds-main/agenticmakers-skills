# Agentic Makers Skills & Guide

**A lightweight (`<=14.5 KB`) MIT global kernel and 10 production-grade agent skills for Claude Code, Cursor, Codex, GitHub Copilot, OpenCode, and Antigravity.**

> **Want the full framework (global rules + core skills + automatic monthly update checks) in one sentence?**
> Paste this into Claude Code, Codex, Antigravity, or OpenCode:
>
> ```text
> Install the Agentic Makers framework from https://agenticmakers.app
> ```

---

## Install the Skills

Install all 10 skills globally via the [skills.sh](https://skills.sh) CLI:

```bash
npx skills add mds-main/agenticmakers-skills
```

Or target your agent explicitly (non-interactive, copied files):

```bash
npx skills add mds-main/agenticmakers-skills -g -a claude-code --copy -y
```

Install individual specialist skills on their own:

```bash
# Cut Vercel & Next.js hosting waste without breaking UX
npx skills add mds-main/agenticmakers-skills --skill vercel-cost-efficiency

# Cut Neon Postgres CU-hr bills while staying surge-scalable
npx skills add mds-main/agenticmakers-skills --skill neon-cost-efficiency

# Safely rescue and harden an existing or vibe-coded app
npx skills add mds-main/agenticmakers-skills --skill am-adopt
```

List all available skills before installing:

```bash
npx skills add mds-main/agenticmakers-skills --list
```

---

## Why `<=14.5 KB` Kernel + On-Demand Skills?

Heavy agent frameworks stuff tens of thousands of tokens into `CLAUDE.md` / `AGENTS.md`, burn context on every turn, and force rigid git worktrees or ceremony-heavy TDD loops even for simple changes.

Agentic Makers takes the opposite architecture:

- **Tiny always-loaded kernel (`<=14.5 KB` in every language; ~12.5 KB in English):** Only the safety baseline, secret hygiene rules, deployment discipline, and skill router stay in your global instructions file.
- **Autonomous for technical work:** The agent does setup and fixes itself through each service's CLI, API or MCP server (Vercel, Neon, GitHub), getting access once; people only sign up, sign in and approve.
- **On-demand specialist playbooks:** Deep procedures (`references/` + zero-network `scripts/`) load only when a task actually needs them—zero wasted tokens on unrelated turns.
- **No forced worktrees or ceremony:** Ship small, verified steps straight on `main` (or use branches whenever you choose), with mandatory automated checks (`lint`, `typecheck`, `test`, `build`, secret scan) before every push.
- **Audit your existing rules:** Paste your current `CLAUDE.md` or `AGENTS.md` into the free **[Rules Checker](https://agenticmakers.app/en/tools/rules-checker)** to catch missing safety rails and context bloat.

---

## The 10 Skills

| Skill | Focus | Highlights |
| --- | --- | --- |
| **`vercel-cost-efficiency`** | **Vercel & Next.js Cost & Surge Scaling** | Telemetry-first audits and day-one defaults across Fast Origin Transfer, Edge/ISR caching (`24h+` + on-demand revalidation), Fluid Compute, Build Minutes, crons, durable workflows, Sandbox snapshots, and Blob cleanup—with zero breakage or UX regressions. |
| **`neon-cost-efficiency`** | **Neon Postgres Cost & Burst Readiness** | Cuts `CU-hr` compute waste while staying burst-ready: Launch vs Scale math, `0.25–8 CU` autoscaling ceilings, scale-to-zero wake discipline, build-time migrations, Neon Auth caching, TOAST avoidance, and online `CONCURRENTLY` indexing. |
| **`am-adopt`** | **Existing & Vibe-Coded App Rescue** | Safely adopts apps built in Lovable, Bolt, v0, Replit, or any existing repo without changing behavior: read-only inventory, backup safety net, non-regressing baseline, reverse-engineered `SPEC.md`, and small reversible commits. See [Existing App Guide](https://agenticmakers.app/en/existing-app). |
| **`am-first-steps`** | **Zero-Friction Setup & Safe Secret Entry** | End-to-end computer setup (Node.js, GitHub CLI, Vercel CLI) and local helper scripts (`check-env.mjs`, `secret-scan.mjs`, `add-key.mjs`, `guide-file.mjs`) that never print secret values or use the network. |
| **`am-build`** | **Spec-Driven Delivery & Deploy Watching** | Runs spec → plan → thin-slice build → live deploy watch (`watch-deploy.mjs`, `after-deploy.mjs`), automated Dependabot security updates, and root-cause debugging. |
| **`am-database`** | **Database Architecture & Security** | Neon by default (or Supabase when requested), separate dev/preview/production environments, Supabase RLS hardening, backup restores, and safe expand-migrate-contract changes. |
| **`am-stack`** | **Production Stack & AI Reliability** | Environment separation, server-only AI calls on best-value models from Tokentide's daily Pareto frontier (`pick-models.mjs`) with fallback & token caps, error boundaries & safe logging, PWA setup, and on-demand third-party skill catalog. |
| **`am-design`** | **Anti-Generic Visual Design (`DESIGN.md`)** | Establishes a deliberate visual direction and design tokens (`DESIGN.md`) before building screens so apps avoid generic AI-slop defaults. |
| **`am-ux`** | **Mobile-First UX & Accessibility** | One clear primary task per screen, thumb-reach phone layouts, keyboard & autofill-friendly forms, unified empty/loading/error/offline states, and real-device checks. |
| **`am-launch-check`** | **Pre-Launch Production Readiness** | Final verification before real users: access control, secret scan, CI checks, error monitoring, backups, privacy disclosures, spending caps, and surge readiness. |

---

## Global Kernel Guide (`v4.6`, 6 Languages)

The `guide/` directory contains the exact `v4.6` global kernel in 6 languages:

| Language | File |
| --- | --- |
| English | [`guide/en/v4.6.md`](guide/en/v4.6.md) |
| Español | [`guide/es/v4.6.md`](guide/es/v4.6.md) |
| Deutsch | [`guide/de/v4.6.md`](guide/de/v4.6.md) |
| Français | [`guide/fr/v4.6.md`](guide/fr/v4.6.md) |
| 日本語 | [`guide/ja/v4.6.md`](guide/ja/v4.6.md) |
| 中文 | [`guide/zh/v4.6.md`](guide/zh/v4.6.md) |

---

## Script Safety Guarantees

Every bundled helper script in `skills/*/scripts/*.mjs`:
- Uses **zero external dependencies** and **zero network access**.
- **Never prints secret values** (`check-env.mjs` and `secret-scan.mjs` report variable names, locations, and categories only).
- Writes files only in the three explicitly scoped scripts (`baseline.mjs`, `guide-file.mjs`, `add-key.mjs`), refusing unsafe paths or unignored `.env` files.

---

## Links

- **Website & Interactive Guide:** https://agenticmakers.app/en
- **Free `CLAUDE.md` / `AGENTS.md` Rules Checker:** https://agenticmakers.app/en/tools/rules-checker
- **Rescue an Existing or Vibe-Coded App:** https://agenticmakers.app/en/existing-app
- **Full Skills Catalog & Verification:** https://agenticmakers.app/en/guide/skills

## License

MIT License — see [LICENSE](LICENSE).
