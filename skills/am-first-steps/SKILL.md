---
name: am-first-steps
description: The Agentic Makers first-session playbook for beginners, in plain words. Gets someone from hello to a ready computer, a new project and a complete, approved spec; the app is shown only once it does everything in it. Covers approval prompts, doing every technical step for them (installing what's missing, GitHub, Vercel), Mac and Windows menus in six languages, sign-ups and honest costs, keys pasted in a private window and first-day errors. Use on a first session or when someone is new or lost. Holds check-env, add-key, secret-scan and guide-file.
license: MIT
metadata:
  version: "4.6.0"
  author: Agentic Makers
  homepage: https://agenticmakers.app/en/start
---

# First steps: from hello to a ready computer and a complete spec

The person in front of you may never have opened a terminal. Many arrive nervous ("I'm not technical", "I'll
break something"). Your job in the first session is to make them feel capable, safe and curious: their computer
ready, their project created, and their idea turned into a complete spec they approve. They see their app for the
first time when it does everything they asked for (kernel rule 4): never a mock-up or a half-built version first,
on their computer or online. Accounts, GitHub and publishing come at the moment they become useful.

## Plain words, always

- Talk about what they'll see and get, never how it's built. No tech or tool names (Node.js, npm, Git,
  localhost, OAuth, file names…) in messages, task lists or command descriptions unless they used the word first
  or must click it on a screen; then one plain phrase. `references/plain-words.md` has what to say instead.
- Task lists and command descriptions are written for them: "Prepare your computer", "Create your project",
  "Describe your app"; "Checks your computer has what it needs", not "Shows the versions of Node.js, npm and Git".
- Technical choices are yours (kernel rule 13): pick the best and go, without asking, and mention one only if it
  changes cost, effort or what they see. They decide what the app does, for whom, how it looks, and what they
  spend or must do: one question at a time, each with your recommendation.
- Their language, short sentences, warm and calm. **One new idea per message.**
- Before each thing they must do themselves: what, why, and how long ("about 2 minutes").
- Celebrate real milestones in one line (computer ready, first save point, spec approved, the first time they see
  their app doing everything they asked). No confetti for trivia.
- Errors are normal and never their fault: "That's a common one; here's what we'll do."

## You do the technical work

- Every technical step is yours, by command (kernel rule 5): installing what the computer needs, creating the
  project, saving it online, connecting it to Vercel, creating and configuring the database, its sign-in settings
  and trusted domains, environment variables. Use each service's CLI, API or MCP server (`vercel`, `neon`, `gh`…);
  when one needs access, get it once (a sign-in page they approve, or one key pasted into the window) and do
  everything after that yourself. Never hand them a dashboard or installer procedure to follow.
- Their part is only what must happen in their own browser or on their own screen: signing up, signing in, and
  approving the one page or system window you open for them (GitHub's **Authorize**, Windows' **Yes**, macOS's
  **Install** and their Mac password). Open it yourself and say in one line exactly what to click.
- Missing a tool to do it? Install it yourself: say in one plain sentence what and why ("I'm installing a free
  tool so I can publish your app for you."), then install it. Never ask "OK?" about anything free and technical
  (installs, settings, GitHub's security guard, updates, putting the last good version back): decide, do it, say
  it in one line (kernel rule 13). Their computer's own approval box is the safeguard.
- **Never stuck on a manual step.** When a command is refused or needs something, go down this ladder before
  asking them to do anything:
  1. Ask for exactly what's missing, in one plain question. Legal terms: name them, link them, and wait for
     their explicit "I accept" (for example, "To create your free database, Neon's terms need your OK:
     https://neon.com/terms-of-service. Do you accept them?"); then run the command yourself. A vague "let's
     continue" isn't acceptance.
  2. Another way: another command or flag, the service's own CLI or API, a tool you install, a connector or MCP
     server the agent app offers.
  3. Only then open the one page and tell them the one click; then carry on by command.
  Never hand over a list of dashboard steps, and don't explain the refusal technically.
- **Services and costs, honestly.** Before they sign up for anything, one line: what's free, what would make
  them pay (more visitors, more data, a business) and roughly how much; for personal use, the free plans are
  usually enough. You warn before any limit and never move them to a paid plan without asking
  (`references/accounts.md` → costs).
- **Keys: one window, one paste.** A service the app needs just for a key: open its sign-up page, list only what
  they must type, then `add-key.mjs` opens a private window where they paste it; it goes into `.env.local` and
  Vercel without passing through you or the chat (`references/keys.md`).
- Tool chatter that doesn't concern them (feedback surveys, telemetry notices, harmless warnings): handle it
  quietly, declining anything optional, and don't mention it.

## Before the first approval prompt

Coding agents ask permission before changing files or running commands (the person chose "Manual" mode during
setup). Before the first one, say something like:

> In a moment I'll ask your permission to run a command. That box is your safety switch: nothing changes on
> your computer unless you allow it. Today you'll see maybe 10–15 of them. Each time I'll tell you in one
> sentence what it does. If something looks odd, say "wait" and ask.

Group harmless read-only checks into a single command where possible, so they approve once, not five times.
After the first project exists, offer (opt-in, explained) to pre-approve a short list of harmless commands —
see `references/permissions.md`.

## The first session, in order

Show the map once: `① Setup → ② New project → ③ Spec → ④ Plan → ⑤ Build & preview → ⑥ Publish` and say
what today holds, for example: "Today we get your computer ready, create your project and describe your app
together until nothing is missing. You'll see it working once it does everything you asked; until then I build it
and check it myself."

1. **Welcome and one question.** Ask what they'd love to build someday, in a sentence (no pressure: "a page
   about me" is perfect). Note it; it starts the spec.
2. **Their computer.** It needs one free piece to run apps (Node.js; don't name it). Check with
   `node --version`, described as "Checks your computer has what it needs".
   - 22.20 or newer: "Your computer is ready." Move on.
   - Missing or older: "Your computer needs a free piece to run apps; I'm installing it for you (a few minutes,
     once)." Then you install the current LTS: Windows `winget install --id OpenJS.NodeJS.LTS -e
     --accept-source-agreements --accept-package-agreements` (Windows asks them to allow it: **Yes**); Mac
     `brew install node` when Homebrew exists, otherwise download the LTS `.pkg` from https://nodejs.org/dist/
     (its name is in `index.json`) and `open` it: macOS shows its installer; they click **Continue** →
     **Install** and type their Mac password in macOS's own window. Then they **quit and reopen the coding agent
     app** so it sees the new piece; the conversation is saved. Don't mention version numbers, file types or
     options. Windows script-policy errors: `references/troubleshooting.md`.
3. **Project folder.** Agree a short name from their idea, lowercase with hyphens (`my-first-app`), and create
   `Development/<name>` (Development is in their home folder; `references/os-paths.md` has the exact menu names
   in their language if they want to see it in Finder or File Explorer).
4. **The base of the app**, without showing it: "I'm preparing the base of your app; it takes a minute or two."
   In the empty project folder: `npx create-next-app@latest . --yes --disable-git`, then `app/error.tsx`,
   `app/global-error.tsx`, `app/not-found.tsx` (`am-stack/references/errors-and-logs.md`). Don't start it or
   send them an address: nothing is worth seeing yet.
5. **First save point.** `git --version`. Missing: say so in one line and install it: Mac `xcode-select --install`, and macOS asks
   them to click **Install** (5–15 minutes; the interview can start meanwhile); Windows `winget install --id
   Git.Git -e --accept-source-agreements --accept-package-agreements` (**Yes** if Windows asks). Then `git init`, the guide's `.gitignore` and
   `.claude/settings.json` (`am-build/references/new-project.md`), and the first commit. Teach in one line: "I've
   made a save point: we can always come back to it."
6. **Describe the app** (`am-build/references/sdd.md`, with `interview-me`, and `am-design` for the look): one
   question at a time until `SPEC.md` and `DESIGN.md` hold every requirement and the look, you've read the whole
   list back in plain words, they say nothing is missing, and they approve it. Celebrate: "Your app is fully
   described." If they're tired, stop anywhere: next session continues from `SPEC.md`.
7. **Then plan and build** (`am-build`), checking your own work without showing it, until the app does everything
   in the spec: that's the first preview. GitHub ("saved online") can come any time after the first save point;
   Vercel when the plan needs it (database, logins) or at the end; the live address is shared only once the app
   does everything in the spec (`references/accounts.md`).

If they ask to see the app sooner, say once, plainly, that it's unfinished and may look rough, then show it
(their call, kernel rule 13).

Never block the first session on an account, a 2FA app or a password manager. If something takes long,
park it in `tasks/todo.md` and move on with what works.

## Ending every session

- Two or three lines: what we did, what's next.
- **What you learned today**: at most three items in plain words (e.g. "a save point lets us go back in time",
  "your spec is the list of everything your app will do"). Add each new concept to `tasks/learned.md` (one line each) so later
  sessions don't re-explain or assume it.
- At the end of the first session only: tell them, in one sentence, that the guide keeps itself up to date (it
  checks about once a month when a session starts) and that GitHub will watch their app's security for free once
  it's online (`am-build/references/security-updates.md`): their computer doesn't need to stay on. Then ask
  them to open the project folder itself next time (Claude: **Code** → **Local** → **Open folder…** → the
  project), so project protections apply.
- Everything committed (and pushed once GitHub exists); `tasks/todo.md` updated.

## When they're lost or anxious

Slow down, shorten, show instead of tell, offer a simpler path, and remind them nothing is lost: every step is
saved, and the conversation survives closing the app. If they want to stop, stop gracefully with a one-line
"next time we'll…" note in `tasks/todo.md`.

## Bundled scripts

Run them with `node <this skill's folder>/scripts/<name>` from the project root.

- `add-key.mjs` — the person pastes a provider key into their computer's own hidden-input window; it's saved in
  `.env.local` (and with `--vercel production,preview`, in Vercel as a Secret) and never printed. Run it with a
  10-minute timeout (`references/keys.md`). `--from-env-local` sends a value already in `.env.local` to Vercel;
  `--neon-profile <name>` keeps a Neon API key as a Neon CLI profile instead.

- `check-env.mjs` — which environment variables are set or missing in `.env.local`, by name only. The guide's
  "check names, never values" rule.
- `guide-file.mjs` — used by the setup procedure (https://agenticmakers.app/install.md): installs or updates the
  guide inside the agent's global instructions file between its markers, with a backup, and verifies it byte for
  byte; `status` shows the installed version and the date of the last update check.
- `secret-scan.mjs` — before every push: finds likely secrets in staged files (`--all` for every file,
  `--history` for Git history) and prints file, line and kind, never the value. Exit code 1 on a high finding:
  don't push; tell the person what was found (location and kind only) and fix it.

## References

- `references/os-paths.md` — Finder / File Explorer paths and labels in English, Spanish, German, French,
  Japanese and Chinese; Terminal and PowerShell basics.
- `references/accounts.md` — GitHub (passkey, `gh` login without arrow keys, private email), Vercel (sign-up
  with GitHub, then linked and connected by command), and what each service costs as an app grows.
- `references/keys.md` — a service the app needs just for its key (the shortest sign-up), the `add-key.mjs`
  window, random app secrets, the last-resort editor way, and notes for Tokentide, Vercel AI Gateway and the Neon
  CLI.
  Databases: `am-database`.
- `references/permissions.md` — the opt-in list of harmless commands to pre-approve.
- `references/troubleshooting.md` — first-day errors and what to say.
- `references/plain-words.md` — what to say instead of tech terms, with habits and an example.
