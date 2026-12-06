---
name: am-build
description: The Agentic Makers building playbook. Runs spec-driven development on main, from empty folder to live address - an interview until the spec holds every requirement, a plan whose tasks name their skills, a build checked without showing half-built versions, a first preview once the app does it all, then live. Covers new projects, Dependabot security updates and troubleshooting. Use for every new project, feature, plan or bug, when GitHub emails about security, or when someone says build, new app, publish or it broke.
license: MIT
metadata:
  version: "4.5.0"
  author: Agentic Makers
  homepage: https://agenticmakers.app/en/method
---

# Build: from idea to a live app, one checked step at a time

The guide's kernel holds the rules (plain words; technical choices are yours; the app is shown only once it does
everything in the spec; every push to `main` goes live; secrets never in chat). This skill holds the procedures.
Keep the person in charge of what the app does, for whom, how it looks and what they spend: they decide that; you
make every technical choice, build it and check it.

## Which part to use

| Situation | Read |
| --- | --- |
| A new app in an empty folder (or a new folder) | `references/new-project.md` |
| A project is going to GitHub for the first time, GitHub emailed about security, or GitHub has prepared security fixes | `references/security-updates.md` |
| An idea, a feature, a change of mind | `references/sdd.md` (spec → plan → build → check → go live) |
| Watching a deploy to green or fixing a failed deploy | `references/deploy-watch.md` (`scripts/watch-deploy.mjs`, `scripts/after-deploy.mjs`) |
| Something doesn't work, a deployment failed, the live site has a problem | `references/troubleshooting.md` |

A folder that already holds an app is never a new project: use `am-adopt`.

## The loop for every piece of work

1. **Spec first** (unless the person chose "quick experiment"): interview until `SPEC.md` holds every requirement
   and `DESIGN.md` the look, read the whole list back, and get their approval (`references/sdd.md`). Ask only
   what the app does, for whom, how it looks and what they spend or do; decide everything technical yourself.
2. **Plan**: small tasks in `tasks/plan.md` and the checklist `tasks/todo.md`, each finished and checkable alone,
   each naming the skills it uses ("Skills: am-design, frontend-design, am-ux").
3. **Build one task at a time** on `main` (no branches or pull requests unless the person asks): open the task's
   skills first, small working steps, a commit after each, the task ticked. Check the result yourself (tests, a
   request or a screenshot the person doesn't see); don't open the preview or send a local address yet. Report
   progress in one plain line ("Your watchlist now saves your picks; next, the recommendations").
4. **Check**: lint, type check, tests, build and secret scan (`am-first-steps/scripts/secret-scan.mjs`) pass.
5. **Push** each finished, checked task to `main` (the first time, say once that every push updates the live
   site) and run `scripts/watch-deploy.mjs` (`references/deploy-watch.md`) to watch the Vercel deployment and
   GitHub Actions to the end. Red: fix the root cause, redeploy and watch again (at most 2 tries).
6. **First preview** once every must-have passes its acceptance check and every screen has passed `am-design`'s
   and `am-ux`'s reviews: show the app (your browser preview, or `http://localhost:3000`), walk them through each
   must-have, then their phone. Their changes go back into the spec and plan. From then on, show each finished
   change.
7. **Go live**: share the live address once they're happy with the preview, and ask them to try it on their phone.
8. **Keep the spec alive**: when they change their mind, update `SPEC.md` and the plan first, then the code.

If they ask to see the app before the first preview, say once that it's unfinished, then show it (kernel rule 13).

Accounts and keys arrive just in time, when the plan reaches the database, logins or AI (`am-stack`,
`am-database`); logins are Sign in with Google through Neon Auth, with no Google Cloud setup
(`am-stack/references/auth.md`). Bake in `vercel-cost-efficiency` and `neon-cost-efficiency` defaults as features grow so hosting
and database bills stay lean and handle sudden traffic spikes. Before the first real users, run `am-launch-check`.

## Milestones worth one line of celebration

Spec approved · first save point (commit) · saved online (GitHub) · first preview: the app does everything in the
spec · live on the internet · first security update applied.

## References

- `references/new-project.md` — the seven-step new-project checklist, with the exact commands.
- `references/sdd.md` — spec (with the coverage list), plan, build, check, first preview and go live in detail,
  with what to say at each step.
- `references/deploy-watch.md` — watching every Vercel deployment and CI run to green, the 2-try fix-and-redeploy
  loop, and the optional Claude Code `PostToolUse` hook (`scripts/watch-deploy.mjs`, `scripts/after-deploy.mjs`).
- `references/security-updates.md` — switching on Dependabot per repo, applying its fixes on `main`, GitHub's
  emails explained, the old recurring tasks from Guide v3.
- `references/troubleshooting.md` — what to do when something goes wrong, for the person and for you.
