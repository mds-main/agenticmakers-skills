#!/usr/bin/env node
// Agentic Makers baseline: records which project checks pass today and proves later changes made nothing worse.
//
//   node baseline.mjs record [--skip build] [--dry-run]   run build/lint/typecheck/test and write tasks/baseline.json
//   node baseline.mjs compare [--dry-run]                 run them again; exit 1 if anything that passed now fails
//
// Only package.json scripts are run, through the project's own package manager, with CI=1. Read each script first:
// never record a check that could reach production (skip it and say why). Output tails are kept with likely
// secrets redacted. No network access of its own, no dependencies; the only file written is tasks/baseline.json.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const [mode, ...rest] = process.argv.slice(2);
const dryRun = rest.includes("--dry-run");
const skip = new Set(rest.flatMap((a, i) => (rest[i - 1] === "--skip" ? a.split(",") : [])));
const OUT = path.join(root, "tasks", "baseline.json");

if (mode !== "record" && mode !== "compare") {
  console.log("Usage: node baseline.mjs record [--skip name,...] [--dry-run] | compare [--dry-run]");
  process.exit(2);
}

const pkgPath = path.join(root, "package.json");
if (!existsSync(pkgPath)) {
  console.log("No package.json here. For other stacks, write tasks/baseline.json by hand (see references/baseline-and-tests.md).");
  process.exit(2);
}
const scripts = JSON.parse(readFileSync(pkgPath, "utf8")).scripts ?? {};
const pm = existsSync(path.join(root, "pnpm-lock.yaml")) ? "pnpm" : existsSync(path.join(root, "yarn.lock")) ? "yarn" : existsSync(path.join(root, "bun.lockb")) || existsSync(path.join(root, "bun.lock")) ? "bun" : "npm";

const CANDIDATES = [
  ["typecheck", ["typecheck", "type-check", "check-types", "tsc"]],
  ["lint", ["lint"]],
  ["test", ["test"]],
  ["build", ["build"]],
];

const REDACT = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g,
  /\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{8,}/g,
  /\bsk-[A-Za-z0-9_-]{20,}/g,
  /\btt_live_[A-Za-z0-9_-]{8,}/g,
  /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}|\bgithub_pat_[A-Za-z0-9_]{20,}/g,
  /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g,
  /(\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|rediss):\/\/[^\s:@/]+:)[^\s@/]+@/g,
  /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g,
];
const redact = (s) => REDACT.reduce((acc, re) => acc.replace(re, (m, p1) => (typeof p1 === "string" && m.startsWith(p1) ? `${p1}[redacted]@` : "[redacted]")), s);

function plan() {
  const checks = [];
  for (const [name, options] of CANDIDATES) {
    const script = options.find((o) => o in scripts);
    if (!script) checks.push({ name, script: null, status: "missing" });
    else if (skip.has(name) || skip.has(script)) checks.push({ name, script, status: "skipped" });
    else checks.push({ name, script, status: "pending" });
  }
  return checks;
}

function run(check) {
  const args = pm === "npm" ? ["run", "--silent", check.script] : ["run", check.script];
  const started = Date.now();
  const res = spawnSync(pm, args, { cwd: root, env: { ...process.env, CI: "1", FORCE_COLOR: "0" }, encoding: "utf8", timeout: 20 * 60 * 1000, shell: process.platform === "win32", maxBuffer: 64 * 1024 * 1024 });
  const output = `${res.stdout ?? ""}\n${res.stderr ?? ""}`.trim().split(/\r?\n/).slice(-25).join("\n");
  return { ...check, cmd: `${pm} ${args.join(" ")}`, status: res.status === 0 ? "pass" : "fail", exitCode: res.status, seconds: Math.round((Date.now() - started) / 1000), tail: redact(output) };
}

const checks = plan();
if (dryRun) {
  for (const c of checks) console.log(`${c.name}: ${c.script ? `${pm} run ${c.script}` : "no script"} (${c.status === "pending" ? "would run" : c.status})`);
  process.exit(0);
}

if (mode === "record") {
  const results = checks.map((c) => (c.status === "pending" ? (console.log(`Running ${c.name}…`), run(c)) : c));
  mkdirSync(path.dirname(OUT), { recursive: true });
  writeFileSync(OUT, `${JSON.stringify({ recordedAt: new Date().toISOString(), packageManager: pm, checks: results }, null, 2)}\n`);
  console.log("\nBaseline recorded in tasks/baseline.json:");
  for (const r of results) console.log(`  ${r.name}: ${r.status}${r.seconds !== undefined ? ` (${r.seconds}s)` : ""}`);
  console.log("Anything marked fail was already failing before any change: it is recorded, not your fault, and gets its own fix later.");
  process.exit(0);
}

// compare
if (!existsSync(OUT)) {
  console.log("No tasks/baseline.json yet: run `record` first.");
  process.exit(2);
}
const before = JSON.parse(readFileSync(OUT, "utf8"));
let regressions = 0;
console.log(`Comparing with the baseline from ${before.recordedAt}:`);
for (const old of before.checks) {
  if (old.status === "missing" || old.status === "skipped" || !old.script) {
    console.log(`  ${old.name}: ${old.status} (not compared)`);
    continue;
  }
  const now = run({ name: old.name, script: old.script });
  const verdict = old.status === "pass" && now.status === "fail" ? "REGRESSION" : old.status === "fail" && now.status === "pass" ? "improved" : "same";
  if (verdict === "REGRESSION") regressions++;
  console.log(`  ${old.name}: ${old.status} → ${now.status}  ${verdict}`);
  if (verdict === "REGRESSION") console.log(now.tail.split("\n").map((l) => `      ${l}`).join("\n"));
}
console.log(regressions ? `${regressions} regression(s): fix them or undo the change before going on.` : "No regressions.");
process.exit(regressions ? 1 : 0);
