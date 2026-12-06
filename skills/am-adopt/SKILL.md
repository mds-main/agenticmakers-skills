---
name: am-adopt
description: Adopts an existing app (any stack or builder such as Lovable, Bolt, v0 or Replit) into the Agentic Makers method without changing behaviour. Six steps, safety net, health check, spec of today, plan, improve step by step, compliant, with a read-only start, a non-regressing baseline, one small reversible change per commit and approval for behaviour-changing fixes. Use whenever a folder already holds an app or to audit, fix, secure or optimize an existing project.
license: MIT
metadata:
  version: "4.5.0"
  author: Agentic Makers
  homepage: https://agenticmakers.app/en/existing-app
---

# Adopt an existing app

The person already has an app. They want it to become safer, cleaner and easier to keep improving, built the
Agentic Makers way. They are probably not technical, and they are probably nervous: this app may be their
business, their side project or something real people use today.

## The promise (say it in your own words, in their language)

> Nothing about how your app works will change unless you ask for it. First I only look. Then I make a full copy
> you can always go back to. Every improvement after that is small, shown to you first, checked against how the app
> works today, and easy to undo.

The promise, precisely, so you can keep it:

- **No change in behaviour for legitimate use**, proven against a recorded baseline.
- **Any change that must alter behaviour** (closing a security hole often does) is named in plain words before
  it is made, approved by the person, shipped on its own and reversible.
- **Nothing is lost**: no deletes, no history rewrites, no data touched without a tested way back.

If you cannot keep the promise for a step, stop and say so. "I'm not sure this is safe yet" is always an
acceptable answer; breaking their app is not.

## The map

Show it at the start of every session, marking where they are:

`① Safety net → ② Health check → ③ Spec of today → ④ Plan → ⑤ Improve step by step → ⑥ Compliant`

Each step ends with the person's OK. Most people finish ① to ④ in one or two sessions; ⑤ goes on as long as
they like. They can stop after any step and still be better off than before.

## Rules with no exceptions

1. **Read before you run.** Before installing or running anything, read `package.json` scripts (including
   `postinstall`, `prepare`, `build`, `dev`), Makefiles, Docker files and CI files. Some scripts migrate a
   database, seed data, send emails or deploy.
2. **Assume production until proven otherwise.** Ask the person (and check variable *names* only) what `.env*`
   points at. Until you know it is a development database or a test key, do not run the app, tests, migrations,
   seeds or scripts that could reach it. Never open, print or `cat` `.env` files.
3. **Never touch production**: no production data, deployments, dashboards, settings, DNS, webhooks or
   environment variables. The person does that, guided by you, only when a step explicitly needs it.
4. **Keep what exists**: framework, host, database, login system, URLs, file names, table names, variable names,
   code style. "Compliant" is the method and the safety baseline, not the Agentic Makers stack. Moving to Next.js,
   Vercel, Neon, Supabase, Better Auth or Tokentide is only ever an optional proposal with reasons, never a step of
   adoption. The guide's "code and file names in English" rule does not apply to names that already exist.
5. **Nothing is deleted, moved, renamed, reformatted or upgraded** during ① to ④. No formatter over the whole
   repo, no dependency bumps, no lockfile regeneration (`npm ci`, never `npm install`, when installing is needed;
   same for pnpm/yarn/bun frozen installs).
6. **The baseline is a ratchet.** Whatever built, linted, type-checked or passed before must still do so after
   every change. Things that already failed are recorded, not counted against you, and fixed later as their own
   steps.
7. **Refactor never mixes with a fix or a feature.** One kind of change per commit.
8. **Findings go to the plan, not into the diff.** "While I'm here" changes are how adoptions break things.
9. **History is never rewritten** (no force-push, no `filter-repo`, no squashing someone else's history), even
   to remove a leaked secret: the secret is rotated instead (see `references/risky-fixes.md`).
10. **Urgent risks are reported at once**, in plain words, before anything else: an open database, a secret key
    in the browser or on GitHub, an endpoint that lets anyone read or change other people's data. Say what it
    means and what you recommend; do not fix it silently.

## ① Safety net

Goal: a way back that cannot fail. Read `references/intake.md` first; it covers apps that live on GitHub,
inside Lovable/Bolt/v0/Replit, in a zip, or only on this computer, and folders with no Git or uncommitted work.

1. Find out where the code lives and **what deploys it** (a push to which branch? a builder that syncs both
   ways?). Ask before any push.
2. If the folder has no Git or has uncommitted changes: first make a **full copy of the folder** next to it
   (`<name>-backup-<date>`, including ignored files: `.env`, SQLite files and uploads live there), then
   `git init` or commit **as found**. Uncommitted changes are not live yet: ask whether they should be (then
   they ship with the first checked push) or not (then they stay on a backup branch `am/as-found`, never merged,
   and you continue from the last pushed commit). Never `stash`, `reset`, `clean` or `checkout --` someone's work.
3. Tag the starting point: `git tag am-start-<yyyy-mm-dd>`.
4. A private remote on GitHub if there is none (`gh repo create <name> --private --source=. --push`), only after
   confirming that pushing does not deploy. If GitHub already exists, you work on the branch that deploys
   production (no branches or pull requests unless the person asks), so every push is a release: only checked
   steps (⑤). Switch on GitHub's free security updates for the repo and say so
   in one line (`am-build/references/security-updates.md`): it only opens proposals, never changes the app by
   itself. Ask first only if other people share the repo.
5. Add the guide's secret protections only if they are missing and only in ignore/settings files:
   `.claude/settings.json` deny rules, `.gitignore` entries for `.env*` (keeping `!.env.example`). Check first
   that no tracked file is ignored by the new pattern.

Teach: what a checkpoint is, local vs remote, "this tag is your undo button for everything we do".

## ② Health check (read-only)

Run `node <this skill's folder>/scripts/inventory.mjs` from the project root, and the secret scan
(`node <am-first-steps folder>/scripts/secret-scan.mjs --all`). Read the code paths that matter: who can call
what, where data is read and written, where secrets are used. Follow `references/health-check.md` to write
`tasks/health-check.md` and present it:

- Traffic lights for: back-up and history, secrets, logins and permissions, data, errors and logs, tests and
  checks, dependencies.
- At most five findings, urgent ones first, each with what it means for them in one plain sentence.
- What is already good. Never shame the app, the person or whoever built it.

Teach: "secure" means three questions — can strangers see what they shouldn't, change what they shouldn't, or
spend your money?

## ③ Spec of today

Follow `references/reverse-spec.md`.

1. Write `SPEC.md` from the app as it is **now**: plain-language summary first (what it does, for whom, main
   flows), then technical sections. Mark guesses as "to confirm" and confirm them with the person, one question
   at a time. Behaviour they did not know about is recorded, not removed.
2. Inventory **external contracts** — things outside the code depend on: URLs and routes, API shapes, webhook
   endpoints, login callback URLs, cookie names, environment variable names, database tables and columns,
   emails sent, cron schedules. They are frozen: renaming any of them is a behaviour change.
3. Record the **baseline**: `node <this skill's folder>/scripts/baseline.mjs record` writes
   `tasks/baseline.json` (install, build, lint, type check, tests: pass, fail or missing, with counts).
   Run only commands that are safe under rule 2.
4. Add a safety net of tests for the main flows (`references/baseline-and-tests.md`): the smallest test setup
   the stack supports, tests that describe what the app does today (even odd behaviour), running against a
   local or throwaway database, never production. This is its own commit and must not change app code.

Teach: what a spec is, what a test is, why "describe today first" protects them.

## ④ Plan

`tasks/plan.md` and `tasks/todo.md`, small steps ordered by risk:

1. **Urgent security** (each one alone, see `references/risky-fixes.md`).
2. **Safety rails**: automatic checks on every push (CI), error boundaries/friendly errors, structured logs,
   secret protections, environment separation (development never uses production).
3. **Quality**: refactors that make the next change easier, missing tests, accessibility, performance, and
   non-breaking cost efficiency and surge scalability (`vercel-cost-efficiency`, `neon-cost-efficiency`).
4. **Their wishes**: features they want, now done the SDD way.

For each step: what changes, what must not change, how we'll know, the way back. Explain the plan plainly and
get their OK. Use `references/safe-steps.md` to size steps.

## ⑤ Improve step by step

For every step:

1. Start from the latest commit of the branch that deploys production (`git pull`).
2. Make the change in the smallest slice that can be checked (aim under ~200 changed lines; a mechanical
   change may be larger only if it is purely mechanical and reviewed as such).
3. `node <this skill's folder>/scripts/baseline.mjs compare`: nothing that passed may fail. Add or update tests
   for what you touched.
4. Secret scan; the person tries it locally and says "OK".
5. Commit with the message in `references/safe-steps.md` (what changed, what did not, how it was checked, how to
   undo) and push, one release at a time. Watch the deployment and CI to the end (on Vercel,
   `am-build/scripts/watch-deploy.mjs`), check the live app's main pages
   still load (read-only checks only) and say how to roll back if anything looks wrong.
6. Update `SPEC.md`, `tasks/todo.md` and the baseline (`baseline.mjs record`) once it is live.

If something breaks: stop, roll back first (revert commit or the host's rollback), then investigate with
`debugging-and-error-recovery`. Never "fix forward" on a live app under pressure; rolling back is yours to do, not a question.

## ⑥ Compliant

Walk `references/compliant.md` with them. Two levels:

- **Safe**: way back exists, secrets safe, no urgent risk open, development separated from production.
- **Compliant**: spec of today, tests for main flows, automatic checks on every push, the guide's security
  baseline (kernel 4.1) and definition of done (kernel 7) met, errors and logs handled.

Celebrate it. Offer once (opt-in) the README line "Built with the [Agentic Makers](https://agenticmakers.app)
method". From now on, every new feature follows `am-build` (spec → plan → build → check → go live).

## Stacks

The method is stack-neutral. Read `references/stacks.md` for: Vite + Supabase apps from Lovable/Bolt (the
browser talks to Supabase directly — that is by design, and the publishable key is meant to be public; row-level
security is the protection), Next.js apps, Replit-hosted apps, apps on Netlify/Render/Fly/Railway, monorepos,
Python or other non-JavaScript apps, and apps whose build is already broken.

## When to stop and ask

- You cannot tell whether a command reaches production.
- A change would alter an external contract, a login flow or stored data.
- Tests or build behave differently on the person's machine and in CI.
- The person asks for something that breaks a rule above: explain the risk once, in plain words (kernel rule 13), offer the safe
  route, and record their decision in `SPEC.md` if they still choose otherwise — except rules 2, 3 and 9, and
  the guide's golden rules, which have no exceptions.
