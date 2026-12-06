# Accounts: GitHub and Vercel, as milestones

Bring each one in when it becomes useful, framed as a win: GitHub = "your app is saved online, safe even if your
laptop dies" (any time after the first save point); Vercel = "your app has a real address anyone can open" (when
the plan needs it, such as for the database or logins, or when the app does everything in the spec). Skip what's
already done (`gh auth status`, `npx vercel whoami`).

**You do every technical step, by command (kernel rule 5).** The person only signs up, signs in, and clicks
**Authorize**, **Install** or **Allow** on the one page you open for them. Never hand them a dashboard procedure
("open vercel.com/new, pick the team, click Import…"): if you lack a tool to do it, install it (asking first, since
it's a program on their computer) and do it yourself.

## GitHub — "saved online" (~5 minutes of their time)

1. **Account** (theirs): https://github.com/signup (free). The username appears in project addresses, so suggest
   something they're happy to show. For two-factor authentication, recommend a **passkey** (Face ID, Touch ID,
   Windows Hello, or the phone) — no extra app needed. GitHub may require 2FA within a few weeks of sign-up; if
   they want to do it later, note it in `tasks/todo.md` and move on.
2. **The GitHub tool** (yours; `gh --version`). Missing: say once "I'm installing GitHub's free tool so I can
   save your app online for you.", then install it yourself: Windows `winget install --id GitHub.cli -e
   --accept-source-agreements --accept-package-agreements` (Windows may ask them to allow it: **Yes**); Mac
   `brew install gh` when Homebrew exists, otherwise the official `gh_*_macOS_universal.zip` from
   https://github.com/cli/cli/releases/latest unpacked into `~/.local/bin` (no password needed). If the command
   still isn't found, ask them to quit and reopen the agent app (the conversation is saved).
3. **Sign in** (they approve): `gh auth login --hostname github.com --git-protocol https --web`. It prints a
   one-time code and opens the browser. Tell them: "Copy the 8-character code shown here, paste it in the page
   that opens, click **Continue**, then **Authorize**." Then check `gh auth status`.
4. **Identity for save points** (yours, private email):
   - `gh api user --jq '"\(.id)+\(.login)@users.noreply.github.com"'` → use as `git config --global user.email`
   - `git config --global user.name "<their name or username>"`
   - `git config --global init.defaultBranch main`
   - `gh auth setup-git` (so pushes use the login above).
5. **The project's twin** (yours): `gh repo create <project-name> --private --source=. --remote=origin --push`.
   Offer to show the page (`gh repo view --web`). Teach local vs remote: "your computer is the workshop; GitHub,
   the safe warehouse. They don't sync on their own: I send each save point up."

## Vercel — "live on the internet" (~3 minutes of their time)

1. **Account** (theirs): no account yet → open https://vercel.com/signup for them: **Hobby**, **Continue with
   GitHub** (no new password). Hobby is free for personal, non-commercial projects; commercial use needs Pro.
2. **Sign in** (they approve): `npx vercel login` (answer `y` yourself if npx asks to install it); the browser
   opens: they click **Continue with GitHub** / **Confirm**. Check `npx vercel whoami`.
3. **Create and connect the project** (yours, no dashboard):
   - `npx vercel link --yes --project <project-name>` creates the Vercel project and links the folder. If they
     belong to several Vercel teams, ask one operational question ("Should this app be yours or <team>'s?") and
     add `--team <slug>`.
   - `npx vercel git connect --yes` connects the GitHub repo, so every push to `main` publishes.
   - If it says Vercel can't reach the repository, Vercel's GitHub app needs their OK, once: open
     https://github.com/apps/vercel/installations/new (already installed: https://github.com/settings/installations
     → Vercel → **Configure**) and say "On the GitHub page that just opened, click **Install** (or **Save**),
     leaving the options as they come." Then run `git connect` again.
   - Keep the detected settings; set the function region in `vercel.json` (`regions`) next to the database when
     one is added.
4. **First deployment** (yours): the next push publishes; if nothing is waiting, `npx vercel deploy --prod` once.
   Watch it to the end (`am-build/references/deploy-watch.md`). If the app doesn't yet do everything in the spec,
   don't open the address or celebrate it: say it's ready for later.
5. After the first preview (`am-build/references/sdd.md`), share the live address. Milestone. Explain: from now on
   every push to `main` updates this address within minutes, so I only push work that is checked and that they
   have tried; if something ever breaks, I put the last good version back right away.

## What's free, and what growth costs (say it before they sign up)

Each service is introduced with one honest line: what's free, what would make them pay, roughly how much, and that
you'll warn them first. For personal use, the free plans are usually enough: say so. Write it in `SPEC.md` → **Services and costs** so it's never a surprise. Current prices:
https://agenticmakers.app/en/costs (`/es/cuanto-cuesta`, `/de/kosten`, `/fr/couts`, `/ja/costs`, `/zh/costs`).

| Service | Free while learning | What makes them pay |
| --- | --- | --- |
| GitHub | Free, private projects included | Nothing, for one person |
| Vercel | Hobby: free for personal, non-commercial apps. Past its limits, features pause until the 30-day window resets: never a surprise bill | A business app, or one that outgrows Hobby: Pro, 20 USD a month per member (with 20 USD of usage included) |
| Neon (database) | Free plan: 100 projects, each with 100 compute hours a month (it sleeps when idle, so a small app fits) and its own storage | If the month's free hours run out, the database pauses until next month: before real people depend on it, Launch, billed by use with no minimum (often about 15 USD a month for steady use), on the Vercel invoice |
| A service just for a key | Usually a free tier (say its limit) | Its paid tier, with the price you found on its official page |

- Say "free to start", never just "free": if the app grows (more visitors, more data) or makes money, some of these
  will cost money, and you'll say how much before it happens.
- Never sign them up for, or move them to, anything paid without asking (kernel rule 5); set spending caps and
  alerts wherever a service offers them.
- Before real users (`am-launch-check`) and whenever they mention growth, compare usage with the free limits and
  tell them plainly where they stand.
- The coding agent needs its paid plan (they already have it).
