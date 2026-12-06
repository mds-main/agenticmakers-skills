# GitHub's free security updates (Dependabot)

Replaces the weekly security check that Guide v3 ran on the person's computer. GitHub does it in the cloud,
around the clock, for free, also for private repos: no computer needs to be on, and it uses none of the
person's GitHub Actions minutes.

## Switch it on (once per repo, without asking)

When a project gets its GitHub repo (new project step 5, `am-adopt`'s safety net, or an older project), switch it
on. It's free and only prepares proposals, so it's your technical step, never a question for the person (kernel
rule 13): no "Shall I switch it on?". Run (the first line must come first):

```bash
gh api -X PUT repos/<owner>/<repo>/vulnerability-alerts && gh api -X PUT repos/<owner>/<repo>/automated-security-fixes
```

`<owner>/<repo>` from `gh repo view --json nameWithOwner -q .nameWithOwner`. Both need admin rights on the repo
(the owner has them). If GitHub refuses (an organization policy), tell them plainly and show where it's switched
on instead: the repo on github.com → **Settings** → **Advanced Security** → **Dependabot** → **Enable** for
alerts and security updates.

To check: `gh api repos/<owner>/<repo>/automated-security-fixes` answers `"enabled": true`. Then tell them in one
line:

> I've switched on GitHub's free security guard for your app: it watches the pieces your app uses and, when one
> has a known problem, prepares the fix. I test each fix before it goes live.

## At the start of a session in a project on GitHub

```bash
gh pr list --author "app/dependabot" --state open
```

If there are any, say it in one line and apply them ("GitHub has prepared 2 security fixes for your app; I'm
testing and applying them now, about 5 minutes"); if they came with something urgent, do that first and apply the
fixes right after. Never ask whether to apply them. GitHub delivers each fix as a pull request, but the person
never handles it: you apply the fix on `main` yourself, so it is tested like any change. Never apply one unchecked.
One at a time:

1. `gh pr view <number>`: which package and which fixed version; read its notes for breaking changes.
2. On `main`: `npm install <package>@<version>` (a package the app doesn't list directly: `npm update <package>`);
   lint, type check, tests and `npm run build` must pass; run the app and click through the main flow.
3. If it passes: commit ("Security update: <package> <version>"), push and watch it go live. GitHub sees `main`
   has the fixed version and closes its proposal by itself.
4. If it breaks something: undo it (`git checkout -- package.json package-lock.json`) and don't force it. Choose
   the way yourself: usually the small code change the new version needs, then the fix; or wait for a newer fix;
   dismiss the alert only if the problem can't affect this app, and note why in `SPEC.md`. Tell them in one line
   what you did and whether anything is still open.

## "GitHub sent me an email about security"

That's this guard doing its job. Nothing is broken, and their app wasn't hacked: a package their app uses has a
known problem and GitHub has (usually) prepared the fix. Say: "Open me in the project and say *check the
security updates*." Then follow the steps above: you check and apply them; they don't decide anything.

## Coming from Guide v3

Earlier versions created two recurring tasks in the agent (a Sunday security check and a monthly guide update)
that only ran with the computer on. Both are replaced: security by this guard, updates by the guide's own check
at the start of a session. Delete both tasks from the agent's scheduled tasks or automations (if you can't, tell
them where to switch them off), switch on this guard for each project on GitHub, and say both in one line.
