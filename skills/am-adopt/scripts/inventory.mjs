#!/usr/bin/env node
// Agentic Makers inventory: a read-only description of an existing app, for the health check.
// Prints stack, package manager, scripts that need care, environment variable NAMES (never values), hosting and CI
// files, routes and endpoints, and Git facts (credentials in remote URLs are redacted). No network, no writes,
// no dependencies. Run it from the project root: node inventory.mjs [--json]
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const SKIP_DIRS = new Set(["node_modules", ".git", ".next", ".vercel", "dist", "build", "out", "coverage", ".turbo", ".venv", "venv", "vendor", ".svelte-kit", ".nuxt", ".output", ".expo"]);
const CODE_EXT = /\.(?:[cm]?[jt]sx?|vue|svelte|astro|py|rb|php|go|rs|java|kt|swift|dart|sql|toml|ya?ml)$/;
const MAX_FILES = 8000;

const exists = (p) => existsSync(path.join(root, p));
const read = (p) => {
  try {
    return readFileSync(path.join(root, p), "utf8");
  } catch {
    return null;
  }
};
const sh = (cmd, args) => {
  try {
    return execFileSync(cmd, args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return null;
  }
};
const redactUrl = (u) => u.replace(/(\/\/)[^@/\s]+@/, "$1[redacted]@");

function walk(dir, out) {
  if (out.length >= MAX_FILES) return out;
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const e of entries) {
    if (out.length >= MAX_FILES) break;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (!SKIP_DIRS.has(e.name)) walk(full, out);
    } else if (e.isFile()) out.push(path.relative(root, full).split(path.sep).join("/"));
  }
  return out;
}

const files = walk(root, []);
const report = {};

// --- Package and stack ---------------------------------------------------------------------------------------
const pkgText = read("package.json");
let pkg = null;
try {
  pkg = pkgText ? JSON.parse(pkgText) : null;
} catch {
  report.packageJson = "present but not valid JSON";
}
const deps = { ...(pkg?.dependencies ?? {}), ...(pkg?.devDependencies ?? {}) };
const has = (name) => Object.prototype.hasOwnProperty.call(deps, name);
const hasPrefix = (prefix) => Object.keys(deps).some((d) => d.startsWith(prefix));

const stack = [];
const detect = [
  ["Next.js", () => has("next")],
  ["Vite", () => has("vite")],
  ["React", () => has("react")],
  ["Vue / Nuxt", () => has("vue") || has("nuxt")],
  ["Svelte / SvelteKit", () => has("svelte") || has("@sveltejs/kit")],
  ["Astro", () => has("astro")],
  ["Remix / React Router", () => hasPrefix("@remix-run/") || has("@react-router/dev")],
  ["Expo / React Native", () => has("expo") || has("react-native")],
  ["Express / Fastify / Hono", () => has("express") || has("fastify") || has("hono")],
  ["TypeScript", () => has("typescript") || exists("tsconfig.json")],
  ["Tailwind CSS", () => has("tailwindcss")],
  ["Supabase", () => hasPrefix("@supabase/") || exists("supabase/config.toml")],
  ["Neon", () => has("@neondatabase/serverless")],
  ["Prisma", () => has("prisma") || has("@prisma/client") || exists("prisma/schema.prisma")],
  ["Drizzle", () => has("drizzle-orm")],
  ["Firebase", () => has("firebase") || has("firebase-admin")],
  ["MongoDB / Mongoose", () => has("mongodb") || has("mongoose")],
  ["Better Auth", () => has("better-auth")],
  ["Auth.js / NextAuth", () => has("next-auth") || hasPrefix("@auth/")],
  ["Clerk", () => hasPrefix("@clerk/")],
  ["Stripe", () => has("stripe") || hasPrefix("@stripe/")],
  ["AI SDK", () => has("ai") || hasPrefix("@ai-sdk/")],
  ["OpenAI SDK", () => has("openai")],
  ["Anthropic SDK", () => has("@anthropic-ai/sdk")],
  ["Sentry", () => hasPrefix("@sentry/")],
  ["Resend", () => has("resend")],
  ["Python", () => exists("requirements.txt") || exists("pyproject.toml")],
  ["PHP", () => exists("composer.json")],
  ["Ruby", () => exists("Gemfile")],
  ["Go", () => exists("go.mod")],
];
for (const [name, test] of detect) if (test()) stack.push(name);
report.stack = stack;
report.versions = Object.fromEntries(["next", "react", "vite", "typescript", "@supabase/supabase-js", "better-auth", "next-auth"].filter(has).map((d) => [d, deps[d]]));

const lockfiles = [["pnpm-lock.yaml", "pnpm"], ["yarn.lock", "yarn"], ["bun.lockb", "bun"], ["bun.lock", "bun"], ["package-lock.json", "npm"]];
const lock = lockfiles.find(([f]) => exists(f));
report.packageManager = lock ? `${lock[1]} (${lock[0]})` : pkg ? "npm? (no lockfile: installs are not reproducible)" : "none";
report.workspaces = Boolean(pkg?.workspaces) || exists("pnpm-workspace.yaml") || exists("turbo.json") || exists("nx.json");

// --- Scripts that need care -----------------------------------------------------------------------------------
const CAREFUL = /(migrat|seed|reset|db push|db:push|deploy|publish|release|upload|prisma\s+(?:migrate|db)|drizzle-kit\s+(?:push|migrate)|supabase\s+(?:db|functions\s+deploy)|vercel|netlify|firebase\s+deploy|wrangler|rm\s+-rf|curl|wget)/i;
const scripts = pkg?.scripts ?? {};
report.scripts = Object.keys(scripts);
report.scriptsNeedingCare = Object.entries(scripts)
  .filter(([name, cmd]) => CAREFUL.test(cmd) || /^(pre|post)?install$|^prepare$/.test(name))
  .map(([name, cmd]) => `${name}: ${cmd}`);
report.checks = ["build", "lint", "typecheck", "type-check", "check-types", "test", "test:e2e", "check"].filter((s) => s in scripts);

// --- Environment variable names (never values) ----------------------------------------------------------------
const envFiles = files.filter((f) => /(^|\/)\.env(\..+)?$/.test(f));
report.envFiles = envFiles;
const namesInFiles = new Map();
for (const f of envFiles) {
  for (const line of (read(f) ?? "").split(/\r?\n/)) {
    const m = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=/.exec(line);
    if (m) namesInFiles.set(m[1], [...(namesInFiles.get(m[1]) ?? []), f]);
  }
}
const referenced = new Set();
const ENV_REFS = [
  /process\.env\.([A-Z_][A-Z0-9_]*)/g,
  /process\.env\[["']([A-Z_][A-Z0-9_]*)["']\]/g,
  /import\.meta\.env\.([A-Z_][A-Z0-9_]*)/g,
  /Deno\.env\.get\(["']([A-Z_][A-Z0-9_]*)["']\)/g,
  /os\.environ(?:\.get\(|\[)["']([A-Z_][A-Z0-9_]*)["']/g,
  /getenv\(["']([A-Z_][A-Z0-9_]*)["']\)/g,
];
const codeFiles = files.filter((f) => CODE_EXT.test(f));
for (const f of codeFiles) {
  const full = path.join(root, f);
  if (statSync(full).size > 1_000_000) continue;
  const text = read(f) ?? "";
  for (const re of ENV_REFS) for (const m of text.matchAll(re)) referenced.add(m[1]);
}
const PUBLIC_PREFIX = /^(NEXT_PUBLIC_|VITE_|PUBLIC_|EXPO_PUBLIC_|REACT_APP_|NUXT_PUBLIC_|GATSBY_)/;
const SECRET_HINT = /(SECRET|PASSWORD|PRIVATE|SERVICE_ROLE|DATABASE_URL|TOKEN|API_KEY)/;
const PUBLIC_OK = /(PUBLISHABLE|ANON_KEY|SITE_URL|APP_URL|_URL$|DSN$)/;
const allNames = [...new Set([...referenced, ...namesInFiles.keys()])].sort();
report.envNames = allNames.map((n) => ({
  name: n,
  usedInCode: referenced.has(n),
  definedIn: namesInFiles.get(n) ?? [],
  warning: PUBLIC_PREFIX.test(n) && SECRET_HINT.test(n) && !PUBLIC_OK.test(n) ? "public prefix on what looks like a secret" : undefined,
}));

// --- Hosting, CI, rules files ---------------------------------------------------------------------------------
const MARKERS = [
  "vercel.json", ".vercel/project.json", "netlify.toml", "render.yaml", "fly.toml", "railway.json", "railway.toml", "wrangler.toml", "Dockerfile",
  "docker-compose.yml", "firebase.json", "app.json", "eas.json", ".replit", "replit.nix", "Procfile", "supabase/config.toml", "prisma/schema.prisma",
  "AGENTS.md", "CLAUDE.md", ".cursorrules", ".github/copilot-instructions.md", ".claude/settings.json", "SPEC.md", "README.md", ".gitignore", ".env.example",
];
report.markers = MARKERS.filter(exists);
report.ci = files.filter((f) => f.startsWith(".github/workflows/") || f === ".gitlab-ci.yml" || f.startsWith(".circleci/"));
report.migrations = files.filter((f) => /(^|\/)(migrations|drizzle)\/.+\.(sql|ts|js)$/.test(f)).length;
report.tests = files.filter((f) => /(\.|\/)(test|spec)\.[cm]?[jt]sx?$|(^|\/)(__tests__|tests?|e2e)\//.test(f) && CODE_EXT.test(f)).length;
const gi = read(".gitignore") ?? "";
report.gitignoreCoversEnv = /^\s*\.env\*?\s*$|^\s*\.env\.\*\s*$|^\s*\.env\.local\s*$/m.test(gi);

// --- Routes and server endpoints ------------------------------------------------------------------------------
const routes = [];
for (const f of files) {
  if (/(^|\/)app\/.*\/?(page|route)\.[jt]sx?$/.test(f) || /(^|\/)pages\/.+\.[jt]sx?$/.test(f) || /(^|\/)src\/routes\/.+\.(svelte|[jt]sx?)$/.test(f)) routes.push(f);
  else if (/(^|\/)(api|functions|netlify\/functions|supabase\/functions)\/.+\.[jt]s$/.test(f) && !/\/_shared\//.test(f)) routes.push(f);
}
report.routes = routes.slice(0, 200);
report.routesTotal = routes.length;
report.serverActionFiles = codeFiles.filter((f) => /^\s*["']use server["']/m.test(read(f) ?? "")).slice(0, 100);

// --- Git ------------------------------------------------------------------------------------------------------
if (exists(".git")) {
  const remotes = sh("git", ["remote", "-v"]);
  report.git = {
    branch: sh("git", ["branch", "--show-current"]),
    lastCommit: sh("git", ["log", "-1", "--format=%h %cs %s"]),
    commits: sh("git", ["rev-list", "--count", "HEAD"]),
    uncommittedFiles: (sh("git", ["status", "--porcelain"]) ?? "").split("\n").filter(Boolean).length,
    remotes: remotes ? [...new Set(remotes.split("\n").map((l) => redactUrl(l.replace(/\s+\((fetch|push)\)$/, ""))))] : [],
    tags: (sh("git", ["tag", "--list", "--sort=-creatordate"]) ?? "").split("\n").filter(Boolean).slice(0, 10),
    trackedEnvFiles: (sh("git", ["ls-files"]) ?? "").split("\n").filter((f) => /(^|\/)\.env(\..+)?$/.test(f) && !/\.example$/.test(f)),
  };
} else {
  report.git = "no Git repository (make a full copy of the folder before anything else)";
}

// --- Output ---------------------------------------------------------------------------------------------------
if (process.argv.includes("--json")) {
  console.log(JSON.stringify(report, null, 2));
} else {
  const line = (k, v) => console.log(`${k}: ${Array.isArray(v) ? (v.length ? v.join(", ") : "none") : v}`);
  console.log("# Inventory (read-only; no values of any secret are shown)\n");
  line("Stack", report.stack);
  line("Key versions", Object.entries(report.versions).map(([k, v]) => `${k} ${v}`));
  line("Package manager", report.packageManager);
  line("Monorepo/workspaces", report.workspaces ? "yes" : "no");
  line("Checks available", report.checks);
  console.log(`Scripts needing care (read before running anything):${report.scriptsNeedingCare.length ? "" : " none"}`);
  for (const s of report.scriptsNeedingCare) console.log(`  - ${s}`);
  line("Hosting/config/rules files", report.markers);
  line("CI", report.ci);
  line("Test files", report.tests);
  line("Migration files", report.migrations);
  line(".gitignore covers .env files", report.gitignoreCoversEnv ? "yes" : "NO");
  line("Env files present", report.envFiles);
  console.log("Environment variable names:");
  for (const e of report.envNames) console.log(`  - ${e.name}${e.usedInCode ? "" : " (not referenced in code)"}${e.definedIn.length ? ` [in ${e.definedIn.join(", ")}]` : ""}${e.warning ? `  ⚠ ${e.warning}` : ""}`);
  console.log(`Routes and endpoints (${report.routesTotal}${report.routesTotal > 200 ? ", first 200" : ""}):`);
  for (const r of report.routes) console.log(`  - ${r}`);
  line("Files with server actions", report.serverActionFiles);
  if (typeof report.git === "string") line("Git", report.git);
  else {
    line("Git branch", report.git.branch ?? "?");
    line("Last commit", report.git.lastCommit ?? "none");
    line("Commits", report.git.commits ?? "0");
    line("Uncommitted files", report.git.uncommittedFiles);
    line("Remotes", report.git.remotes);
    line("Recent tags", report.git.tags);
    line("Env files tracked by Git (should be none)", report.git.trackedEnvFiles);
  }
}
