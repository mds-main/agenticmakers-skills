# First-day problems

Say what happened in one plain sentence, that it's common, and what you'll do. Never blame.

| Symptom | Cause | Fix |
| --- | --- | --- |
| `command not found: node` / `npx` / `git` / `gh` right after installing | The agent app started before the install, so it doesn't see the new tool | Quit the coding agent app completely and reopen it; the conversation is kept |
| Windows: `npx.ps1 cannot be loaded because running scripts is disabled on this system` | PowerShell's default policy blocks npm's helper scripts | Use `npx.cmd` / `npm.cmd` instead, or, with the person's OK, `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` (explain: allows signed or local scripts for this user only) |
| Mac: a window asks to install "command line developer tools" | `git` (or another tool) isn't installed yet | Click **Install**, accept, wait 5–15 minutes; keep working on what doesn't need Git |
| `xcrun: error: invalid active developer path` | macOS updated and removed the developer tools | `xcode-select --install`, then **Install** |
| `EACCES: permission denied` during `npm install -g` | Global install into a system folder | Don't use `sudo`; use `npx <tool>` instead of a global install |
| Port 3000 already in use | Another dev server is still running | Use the address Next.js prints (often `:3001`), or stop the old one |
| "You've reached your usage limit" / the agent stops mid-task | The coding plan's usage window | Nothing is broken and the work is saved. Tell them the time shown, suggest a break, continue then. Never suggest workarounds that break the provider's terms |
| `gh auth login` shows a menu with arrows that don't respond | Interactive menus don't work through the agent | Cancel, run `gh auth login --hostname github.com --git-protocol https --web` |
| Browser shows "This site can't be reached" for localhost | The dev server isn't running or crashed | Run `npm run dev` again and read the last lines of its output |
| Corporate/school computer blocks installs | Admin restrictions | Explain honestly; options: ask IT, use a personal computer. Don't work around security policies |
| Antivirus quarantines `node.exe` or blocks `npm` | False positive | The person allows it in the antivirus (only for the official Node.js installer path) |

If two tries don't fix it, stop, explain the options, and suggest the help pages:
https://agenticmakers.app/en/help (in their language: `/es/ayuda`, `/de/hilfe`, `/fr/aide`, `/ja/help`,
`/zh/help`).
