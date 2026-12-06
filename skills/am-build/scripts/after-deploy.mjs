#!/usr/bin/env node
// Agentic Makers PostToolUse hook for Claude Code (.claude/settings.json). After any tool call that starts a
// Vercel deployment (a push to the deploy branch, `vercel` / `vercel deploy` / `vercel redeploy`, or the Vercel
// connector's create_deployment), reminds the agent to run the co-located watch-deploy.mjs script in the
// background and follow am-build/references/deploy-watch.md.
// Read-only, dependency-free, no network; prints nothing for other commands and never fails the tool call.

import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const WATCH_SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), "watch-deploy.mjs");

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** True when a `git push` in this command updates targetBranch (default: "main"). */
export function pushesBranch(cmd, currentBranch, targetBranch = "main") {
  const escaped = escapeRegExp(targetBranch);
  const refPattern = new RegExp(`^\\+?(?:[^:]*:)?(?:refs\\/heads\\/)?${escaped}$`);
  for (const match of cmd.matchAll(/\bgit\s+push\b([^;&|]*)/g)) {
    const words = match[1].trim().split(/\s+/).filter(Boolean);
    if (words.some((w) => ["--dry-run", "-n", "--delete", "-d", "--tags"].includes(w))) continue;
    const refspecs = words.filter((w) => !w.startsWith("-")).slice(1);
    if (refspecs.length === 0 && currentBranch === targetBranch) return true;
    if (refspecs.some((r) => refPattern.test(r))) return true;
  }
  return false;
}

/** True for a Vercel CLI call that creates a deployment: `vercel`, `vercel deploy`, `vercel redeploy`. */
export function vercelDeploys(cmd) {
  return cmd.split(/&&|\|\||;|\|/).some((part) => {
    const m = /(?:^|\s)(?:npx(?:\s+-y|\s+--yes)?\s+|pnpm\s+dlx\s+|bunx\s+)?vercel((?:\s+\S+)*)\s*$/.exec(part.trim());
    const sub = m?.[1].trim().split(/\s+/).find((w) => w && !w.startsWith("-"));
    return Boolean(m) && (sub === undefined || sub === "deploy" || sub === "redeploy");
  });
}

/** Returns the PostToolUse context message for Claude Code, or undefined when the tool call started no deployment. */
export function deployContext(event, currentBranch, { targetBranch = "main", watchScript = WATCH_SCRIPT } = {}) {
  const tool = String(event?.tool_name ?? "");
  const command = String(event?.tool_input?.command ?? "");
  // The last deployment URL in the output is the new one (redeploy may print the source deployment first).
  const url = JSON.stringify(event?.tool_response ?? "").match(/https:\/\/[a-z0-9-]+\.vercel\.app/gi)?.at(-1);
  let what;
  let args = url ? `--url ${url}` : "";
  if (tool === "Bash" && pushesBranch(command, currentBranch, targetBranch)) {
    what = `push to ${targetBranch}`;
    args = `--ref ${targetBranch}`;
  } else if (tool === "Bash" && vercelDeploys(command)) {
    what = "Vercel CLI deploy";
  } else if (/__create_deployment$/.test(tool)) {
    what = "Vercel connector deployment";
  }
  if (!what) return undefined;
  const watch = `node "${watchScript}"${args ? ` ${args}` : ""}`;
  return (
    `Deploy watch (am-build): this ${what} starts a Vercel deployment. Run \`${watch}\` now in the background` +
    (args ? "" : " (add --url <deployment url> if the output shows one)") +
    ". When it exits: 0 = tell the user it is live; 1 = fix the root cause and redeploy following " +
    "am-build/references/deploy-watch.md (at most 2 fix attempts, then stop and, if the live app is affected, roll back to the last good deployment; " +
    "never weaken tests/checks or force-push); 2 = tell the user why it could not be watched."
  );
}

function detectTargetBranch(argv, cwd) {
  const idx = argv.indexOf("--branch");
  if (idx !== -1 && argv[idx + 1]) return argv[idx + 1];
  try {
    const ref = execFileSync("git", ["symbolic-ref", "--short", "refs/remotes/origin/HEAD"], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    const branch = ref.replace(/^origin\//, "");
    if (branch) return branch;
  } catch {
    // Fall back to main.
  }
  return "main";
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let input = "";
  for await (const chunk of process.stdin) input += chunk;
  try {
    const event = JSON.parse(input);
    const cwd = event.cwd || process.cwd();
    let currentBranch = "";
    try {
      currentBranch = execFileSync("git", ["rev-parse", "--abbrev-ref", "HEAD"], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    } catch {
      // Not a Git checkout: only explicit refspecs count.
    }
    const targetBranch = detectTargetBranch(process.argv.slice(2), cwd);
    const context = deployContext(event, currentBranch, { targetBranch });
    if (context) console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext: context } }));
  } catch {
    // Not valid JSON: say nothing and never block the tool call.
  }
}
