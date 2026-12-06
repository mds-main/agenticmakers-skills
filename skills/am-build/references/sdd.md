# Spec-driven development, step by step

Skills: `interview-me`, `spec-driven-development`, `planning-and-task-breakdown`, `incremental-implementation`.
Each step ends with the person's OK. Plain words throughout (`am-first-steps/references/plain-words.md`).

## 1. Spec (what and why)

- Interview one question at a time, suggesting an answer they can accept or change. Ask about people, problems,
  goals, the look and what they'll spend or do, never about code. Someone who already knows exactly what they
  want gets fewer questions: confirm and go.
- **Technical choices are yours** (kernel rule 13): libraries, services, database, how logins work, structure,
  settings. Decide with `am-stack`'s defaults, write them in the technical part of `SPEC.md`, and mention one only
  if it changes cost, effort or what they see, as that outcome. Never offer a technical either/or ("Google only,
  or Google and fingerprint?", "Can I install an icon library?"): pick, and go.
- **Coverage**: keep asking until the spec covers each of these that applies:
  1. Who uses it, and where (on a phone in a hurry, at a desk…).
  2. Everything each person can do, as short stories ("I mark a film as seen and rate it").
  3. What the app remembers between visits.
  4. Accounts and who may get in: Sign in with Google by default; private (only them), invited people, or anyone.
  5. AI features, if any, and a monthly spending cap.
  6. Messages it sends (emails, notifications) and when.
  7. Content, languages, and anything that must be true on day one.
  8. The look: `am-design`'s discovery, written in `DESIGN.md`.
  9. What's out, or for later.
  10. How you'll both know each must-have works: one acceptance check per must-have, in plain words.
- **Read it all back**: the whole list in plain words (not file names or section numbers), then "Is anything
  missing?" Repeat until they say nothing is, then ask them to approve it. Items they move to "later" don't block
  the first preview.
- `SPEC.md` starts with a plain-language summary: what, who for, must-haves with their acceptance checks, what's
  out, the look in one line. Then technical sections: the stack pieces needed (only what this app needs), data,
  screens, risks, decisions.
- Decisions the person made against your advice are recorded there (kernel rule 13), so they aren't reopened.

## 2. Plan

- Small tasks, each finished and checkable on its own, in `tasks/plan.md`; the checklist in `tasks/todo.md`.
- Every task names the skills it uses, so they're applied without anyone asking, for example:
  - a screen or flow: `am-design`, `frontend-design`, `emil-design-eng`, `am-ux`, `mobile-native`;
  - data: `am-database`, `neon-postgres`, `neon-cost-efficiency`, `security-and-hardening`;
  - logins: `am-stack/references/auth.md`, `neon-auth`, `security-and-hardening`;
  - AI: `am-stack`, `tokentide-api`, `ai-sdk`; hosting and speed: `vercel-cost-efficiency`.
- The last task before the first preview is always "check every must-have and the look": each acceptance check,
  `am-design`'s anti-generic review and `am-ux`'s checks on every screen.
- Explain the plan plainly: what comes first and why, roughly how many sessions until they see the app.

## 3. Build

- One task at a time, on `main`: no branches or pull requests unless the person asks for them.
- Before starting a task, open the `SKILL.md` of each skill it names and follow it.
- Small working steps, a commit after each ("what and why"), the task ticked.
- Don't show the app yet (kernel rule 4): no preview, no local or live address. Check the result yourself: tests,
  `npm run build`, a request to the running app, and for screens a screenshot you look at in a browser or tool the
  person doesn't see (headless, or a tab not in front of them). If your tool can't do that without showing it,
  review the code against `DESIGN.md` and `am-ux`, and do the visual review at the first preview.
- Report progress in one plain line per task. If they ask to see it sooner, say once that it's unfinished, then
  show it (their call).
- Data, logins, AI: `am-database`, `am-stack` when the plan reaches them, with the security skills.

## 4. Check (every task)

1. Lint, type check, tests and `npm run build` pass locally.
2. Secret scan: `node <am-first-steps>/scripts/secret-scan.mjs` (exit 1: don't push; say what and where).
3. Your own check of the result, as in step 3.

## 5. First preview

When every must-have passes its acceptance check and every screen has passed `am-design`'s anti-generic review
and `am-ux`'s checks:

1. Celebrate in one line, then show the app: your browser preview, or `http://localhost:3000` ("your app, running
   on your computer; only you can see it").
2. Walk them through each must-have, in the spec's order, and let them try it.
3. Then their phone (`am-ux/references/real-device-check.md`).
4. Ask one question: "Does it do what you wanted, and does it feel like *your* app?" Changes go into `SPEC.md` and
   the plan first, then the build. From now on, show each finished change.

## 6. Go live

1. Every finished, checked task is pushed to `main`; Vercel publishes it within minutes. The first time, say once,
   plainly, that from now on every push updates the live site. Before the first preview, don't share the live
   address.
2. Watch it to the end with `node <am-build folder>/scripts/watch-deploy.mjs --ref main` in the background (it
   watches both the Vercel build — including checking that the production domain moved — and GitHub Actions when
   configured; fallback: `npx vercel ls`, `npx vercel inspect <url> --wait`, `gh run watch`).
3. **Green (exit 0):** after the first preview, share the live address and ask them to try it on their phone and
   computer. **Red (exit 1):** follow `references/deploy-watch.md` — reproduce locally, fix the root cause, commit
   and push again, and watch the new deployment (at most 2 fix attempts; then stop and, if the live app is
   affected, put the last good deployment back yourself and tell them). After an Instant Rollback, a `READY` fix
   goes live only when promoted: once it's checked, promote it yourself (`npx vercel promote <url>`) and tell them.

Before the first real users or payments: `am-launch-check`.

## 7. Keep the spec alive

When they change their mind, update `SPEC.md` and the plan first, then code. Quick experiments may skip the
spec (and show early, since they asked for it), never the safety rules.
