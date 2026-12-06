#!/usr/bin/env node
// Agentic Makers env check: which environment variables are set or missing, by NAME only. Never prints a value.
// Read-only, no network, no dependencies.
//
//   node check-env.mjs                     names from .env.example, values checked in .env.local
//   node check-env.mjs NAME OTHER_NAME     check these names instead
//   node check-env.mjs --file .env         check another local file
//
// Exit code 1 when a required name is missing or empty.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const argv = process.argv.slice(2);
const fileIdx = argv.indexOf("--file");
const target = fileIdx >= 0 ? argv[fileIdx + 1] : ".env.local";
const explicit = argv.filter((a, i) => !a.startsWith("--") && (fileIdx < 0 || i !== fileIdx + 1));
const PUBLIC_PREFIX = /^(NEXT_PUBLIC_|VITE_|PUBLIC_|EXPO_PUBLIC_|REACT_APP_|NUXT_PUBLIC_|GATSBY_)/;
const SECRET_HINT = /(SECRET|PASSWORD|PRIVATE|SERVICE_ROLE|DATABASE_URL|TOKEN|API_KEY)/;
const PUBLIC_OK = /(PUBLISHABLE|ANON_KEY|SITE_URL|APP_URL|_URL$|DSN$)/;

/** KEY=VALUE lines → Map(name → hasValue). Values never leave this function. */
function parse(file) {
  const out = new Map();
  if (!existsSync(file)) return null;
  for (const raw of readFileSync(file, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const m = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(line);
    if (!m) continue;
    const value = m[2].replace(/\s+#.*$/, "").trim().replace(/^(["'])(.*)\1$/, "$2");
    out.set(m[1], value.length > 0);
  }
  return out;
}

const example = parse(path.join(root, ".env.example"));
const names = explicit.length > 0 ? explicit : example ? [...example.keys()] : [];
if (names.length === 0) {
  console.log("No names to check: add them to .env.example (names only, no values) or pass them as arguments.");
  process.exit(0);
}

const local = parse(path.join(root, target));
console.log(`Environment check for ${target} (names only, values are never shown):`);
if (!local) console.log(`  ${target} does not exist yet.`);

let missing = 0;
for (const name of names) {
  const state = !local || !local.has(name) ? "missing" : local.get(name) ? "set" : "empty";
  if (state !== "set") missing++;
  const warn = PUBLIC_PREFIX.test(name) && SECRET_HINT.test(name) && !PUBLIC_OK.test(name) ? "  ⚠ public prefix on what looks like a secret: it would be sent to every visitor's browser" : "";
  console.log(`  - ${name}: ${state}${warn}`);
}

if (local && existsSync(path.join(root, ".git"))) {
  try {
    execFileSync("git", ["check-ignore", "-q", target], { cwd: root, stdio: "ignore" });
  } catch {
    console.log(`  ⚠ ${target} is NOT ignored by Git: add .env* (and !.env.example) to .gitignore before committing.`);
  }
}
if (example) {
  const withValues = [...example.entries()].filter(([, has]) => has).map(([n]) => n);
  if (withValues.length) console.log(`  ⚠ .env.example has values for: ${withValues.join(", ")}. It is committed, so keep names only unless they are harmless defaults.`);
}
console.log(missing ? `${missing} to fill in. Open ${target} in your editor, paste each value after "=", save.` : "All set.");
process.exit(missing ? 1 : 0);
