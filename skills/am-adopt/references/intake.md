# Intake: where the app lives and what deploys it

Ask these one at a time, suggesting the likely answer from what you can see. Record answers in
`tasks/health-check.md` under "Intake".

1. **Where is the code?**
   - *This folder, with Git and a GitHub remote*: check `git remote -v` (redact any token in the URL before
     showing it) and `git status`.
   - *This folder, no Git*: follow "No Git" below.
   - *Only inside a builder* (Lovable, Bolt, v0, Replit, Base44, Bubble…): most can sync or export to GitHub.
     Guide the person to the builder's own "Connect GitHub" / "Export" / "Download" button, then clone or unzip
     into `Development/<name>`. Builders that cannot export code (Bubble, many no-code tools) cannot be adopted
     at code level: say so kindly and offer the guide's new-project route as a rebuild *alongside*, never
     replacing the live app until they decide.
   - *A zip or a folder someone sent*: unzip into `Development/<name>`; it has no history yet ("No Git").
2. **Is it live?** Where (URL), on which host, and do real people use it today? Is there real data (users,
   orders, messages)? A live app with real data means maximum care: smaller steps, one release at a time.
3. **What deploys it?** A push to `main`/`master`? Any push (some hosts build every branch)? A builder that
   syncs both ways with GitHub (Lovable does — commits you push appear in Lovable and vice versa)? A manual
   upload? Do not push anything until this is answered.
4. **Is the code here the code that is live?** Compare the deployed commit (the host's CLI or API, e.g.
   `npx vercel inspect <production url>`; or the person tells you) with `git log -1`. If they differ, ask which is the truth before changing anything; never deploy older
   code over newer.
5. **Who else works on it?** A freelancer, a co-founder, a builder's AI? Changes on their side mean
   `git pull` before every session and never rewriting shared branches.
6. **What environments exist?** Names only: which variables are set locally (`.env*` names via the inventory
   script, never values), on the host (`npx vercel env ls`; other hosts through their CLI or API, names only;
   only if nothing reaches them, the person reads names aloud or shows a screenshot without values), and which
   database each points to. Assume production until the
   person confirms otherwise.

## No Git, or uncommitted work

1. Copy the whole folder first, including hidden and ignored files:
   - Mac/Linux: `cp -R <name> <name>-backup-<yyyy-mm-dd>` (from the parent folder).
   - Windows PowerShell: `Copy-Item -Recurse <name> <name>-backup-<yyyy-mm-dd>`.
   Explain: "this is a frozen copy, in case anything at all goes wrong".
2. `git init` if needed, then make sure `.gitignore` covers `node_modules`, build output, `.env*` (except
   `.env.example`) **before** the first commit. Check `git status` for secrets or large files before committing;
   the secret scan helps (`secret-scan.mjs` scans the working tree when there is no Git).
3. Commit everything else as found: message "Snapshot of the app as found". If it holds changes that are not live
   yet and the person doesn't want them live, keep that commit on a backup branch `am/as-found` (never merged).
4. Tag `am-start-<date>`.

Never `git stash`, `git reset --hard`, `git clean`, `git checkout -- .` or delete a file to "tidy up".

## Moving the folder

Do not move or rename an existing project folder to fit `Development/` unless the person wants it and nothing
depends on the path (deploy scripts, IDE workspaces, other tools). If it stays where it is, that's fine: the
guide applies wherever the app is, once it is adopted.

## Project rules that already exist

If the project already has `AGENTS.md`, `CLAUDE.md`, `.cursorrules`, `.github/copilot-instructions.md` or a
builder's rules file: read them, keep them, and add a short "Agentic Makers" section rather than replacing
anything. Project rules about their own code (naming, style, structure) win over your preferences.
