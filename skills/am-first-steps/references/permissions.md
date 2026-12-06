# Fewer approval prompts (opt-in)

After the first project exists and the person has seen a handful of prompts, offer once:

> You've approved quite a few harmless commands today, like "show the status" or "start the app". If you like,
> I can let those run without asking, only in this project. Anything that installs, deletes, publishes or
> spends money will still ask you first. Want that?

Only on a clear yes. For Claude Code, merge into the project's `.claude/settings.json`, keeping the existing
`deny` rules for `.env` files:

```json
{
  "permissions": {
    "allow": [
      "Bash(git status)",
      "Bash(git diff:*)",
      "Bash(git log:*)",
      "Bash(git branch:*)",
      "Bash(node --version)",
      "Bash(npm --version)",
      "Bash(npm run dev)",
      "Bash(npm run lint)",
      "Bash(npm run build)",
      "Bash(npm test)",
      "Bash(npm run check-env)",
      "Bash(gh pr view:*)",
      "Bash(gh run view:*)",
      "Bash(gh run watch:*)",
      "Bash(gh run list:*)",
      "Bash(npx vercel whoami)",
      "Bash(npx vercel env ls:*)",
      "Bash(npx vercel ls:*)",
      "Bash(npx vercel inspect:*)"
    ],
    "deny": ["Read(.env)", "Read(.env.*)", "Read(!.env.example)"]
  }
}
```

Never pre-approve: `git push` (it publishes), `npm install`/`npx` of new packages,
`rm`, `vercel deploy --prod`, `vercel env add`, database commands, anything with `--force`. For other agents,
use their equivalent setting (Codex: approval policy in its settings) with the same list, and explain it.
Commit the settings change ("Allow harmless commands without asking") so it is visible and reversible.
