#!/usr/bin/env node
// Agentic Makers secret scan. Finds likely secrets in a project and prints WHERE they are (file, line, kind),
// never WHAT they are. Read-only, no network, no dependencies.
//
//   node secret-scan.mjs            files staged for the next commit (or the whole folder when there is no Git)
//   node secret-scan.mjs --all      every tracked file (or the whole folder when there is no Git)
//   node secret-scan.mjs --history  lines added anywhere in Git history (slow on big repos)
//
// Exit code 1 when a high-severity finding exists, so it can gate a push. A line containing
// "am-secret-scan: ignore" is skipped (for documented fake examples).
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const args = new Set(process.argv.slice(2));
const MAX_BYTES = 1_000_000;
const SKIP_DIRS = new Set(["node_modules", ".git", ".next", ".vercel", "dist", "build", "out", "coverage", ".turbo", ".venv", "venv", "vendor", ".svelte-kit", ".nuxt", ".output"]);

/** [kind, severity, regex]. Regexes must not span lines. */
const RULES = [
  ["Private key block", "high", /-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----/],
  ["AWS access key", "high", /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/],
  ["GitHub token", "high", /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36,}\b|\bgithub_pat_[A-Za-z0-9_]{50,}\b/],
  ["Stripe live secret key", "high", /\b(?:sk|rk)_live_[A-Za-z0-9]{16,}\b/],
  ["Stripe webhook secret", "high", /\bwhsec_[A-Za-z0-9]{24,}\b/],
  ["Stripe test secret key", "medium", /\b(?:sk|rk)_test_[A-Za-z0-9]{16,}\b/],
  ["Anthropic API key", "high", /\bsk-ant-[A-Za-z0-9_-]{20,}\b/],
  ["OpenAI API key", "high", /\bsk-(?:proj-|svcacct-|admin-)?[A-Za-z0-9_-]{32,}\b/],
  ["Tokentide API key", "high", /\btt_live_[A-Za-z0-9_-]{16,}\b/],
  ["Supabase secret key", "high", /\bsb_secret_[A-Za-z0-9_-]{20,}/],
  ["Google API key", "medium", /\bAIza[0-9A-Za-z_-]{35}\b/],
  ["Slack token", "high", /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/],
  ["SendGrid API key", "high", /\bSG\.[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{16,}\b/],
  ["Resend API key", "high", /\bre_[A-Za-z0-9]{8,}_[A-Za-z0-9]{16,}\b/],
  ["Sentry auth token", "high", /\bsntr[yu]s_[A-Za-z0-9_=-]{40,}/],
  ["Vercel token", "high", /\b(?:vercel_|vc[pk]_)[A-Za-z0-9]{24,}\b/],
  ["npm token", "high", /\bnpm_[A-Za-z0-9]{36}\b/],
  ["Database URL with password", "high", /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|rediss):\/\/[^\s:@/'"`]+:[^\s@/'"`]{3,}@[^\s'"`]+/],
  ["Hard-coded secret assignment", "medium", /\b[A-Z0-9_]*(?:SECRET|PASSWORD|PASSWD|PRIVATE_KEY|API_KEY|ACCESS_TOKEN|AUTH_TOKEN)[A-Z0-9_]*\s*[:=]\s*["'`][^"'`\s$]{12,}["'`]/i],
];

const PLACEHOLDER = /(?:x{6,}|\*{4,}|<[^>]+>|your[-_ ]?(?:key|secret|token)|example|changeme|placeholder|dummy|\.\.\.)/i;

function sh(cmd, argv) {
  try {
    return execFileSync(cmd, argv, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 256 * 1024 * 1024 });
  } catch {
    return null;
  }
}

const hasGit = existsSync(path.join(root, ".git")) && sh("git", ["rev-parse", "--is-inside-work-tree"]) !== null;

function walk(dir, out) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(path.join(dir, entry.name), out);
    } else if (entry.isFile()) {
      out.push(path.relative(root, path.join(dir, entry.name)));
    }
  }
  return out;
}

/** Local env files hold real secrets on purpose; they must be ignored by Git, not scanned. */
function isLocalEnvFile(file) {
  const base = path.basename(file);
  return /^\.env(\..+)?$/.test(base) && !/\.example$|\.sample$|\.template$/.test(base);
}

function jwtRole(token) {
  try {
    const payload = JSON.parse(Buffer.from(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8"));
    return typeof payload.role === "string" ? payload.role : null;
  } catch {
    return null;
  }
}

function scanLine(line) {
  if (line.includes("am-secret-scan: ignore")) return [];
  const found = [];
  for (const [kind, severity, re] of RULES) {
    const m = re.exec(line);
    if (m && !PLACEHOLDER.test(m[0])) found.push({ kind, severity });
  }
  for (const m of line.matchAll(/\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g)) {
    if (jwtRole(m[0]) === "service_role") found.push({ kind: "Supabase service_role key (full database access)", severity: "high" });
  }
  return found;
}

function scanText(label, text, findings) {
  const lines = text.split(/\r?\n/);
  lines.forEach((line, i) => {
    for (const f of scanLine(line)) findings.push({ where: `${label}:${i + 1}`, ...f });
  });
}

const findings = [];
let scanned = 0;

if (args.has("--history")) {
  if (!hasGit) {
    console.log("No Git history here; nothing to scan with --history.");
    process.exit(0);
  }
  const log = sh("git", ["log", "--all", "-p", "--no-color", "--unified=0", "--format=commit %h"]) ?? "";
  let commit = "?";
  let file = "?";
  for (const line of log.split("\n")) {
    if (line.startsWith("commit ")) commit = line.slice(7);
    else if (line.startsWith("+++ b/")) file = line.slice(6);
    else if (line.startsWith("+") && !line.startsWith("+++")) {
      for (const f of scanLine(line.slice(1))) findings.push({ where: `${commit} ${file}`, ...f });
    }
  }
  scanned = -1;
} else {
  let files;
  if (hasGit && !args.has("--all")) files = (sh("git", ["diff", "--cached", "--name-only", "--diff-filter=ACMR"]) ?? "").split("\n").filter(Boolean);
  else if (hasGit) files = (sh("git", ["ls-files"]) ?? "").split("\n").filter(Boolean);
  else files = walk(root, []);

  if (hasGit) {
    for (const f of (sh("git", ["ls-files"]) ?? "").split("\n").filter(Boolean)) {
      if (isLocalEnvFile(f)) findings.push({ where: f, kind: "Environment file tracked by Git (should be ignored)", severity: "high" });
    }
  }

  for (const file of files) {
    if (isLocalEnvFile(file)) continue;
    const full = path.join(root, file);
    let st;
    try {
      st = statSync(full);
    } catch {
      continue;
    }
    if (!st.isFile() || st.size > MAX_BYTES) continue;
    const buf = readFileSync(full);
    if (buf.includes(0)) continue; // binary
    scanText(file, buf.toString("utf8"), findings);
    scanned++;
  }
}

const unique = [...new Map(findings.map((f) => [`${f.where}|${f.kind}`, f])).values()];
const high = unique.filter((f) => f.severity === "high");
console.log(`Secret scan (${args.has("--history") ? "Git history" : args.has("--all") || !hasGit ? "all files" : "staged files"}${scanned >= 0 ? `, ${scanned} files` : ""}). Values are never shown.`);
if (unique.length === 0) {
  console.log("No likely secrets found.");
} else {
  for (const f of unique) console.log(`  [${f.severity}] ${f.where}  ${f.kind}`);
  console.log(`${unique.length} finding(s), ${high.length} high. Open each location yourself; never paste the value in chat.`);
}
process.exit(high.length > 0 ? 1 : 0);
