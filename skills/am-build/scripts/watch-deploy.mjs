#!/usr/bin/env node
// Agentic Makers deploy watcher. Watches a Vercel deployment (and, when the repo has GitHub Actions workflows,
// its CI runs for the same commit) to the end. Read-only, dependency-free, no direct network calls (uses the
// user's local `vercel` / `npx vercel` and `gh` CLIs) and redacts likely secrets from any failure log it prints.
//
//   node watch-deploy.mjs                      watch this checkout's HEAD commit
//   node watch-deploy.mjs --ref main           watch origin/main's tip (after pushing to main)
//   node watch-deploy.mjs --sha <commit>       watch a specific commit SHA
//   node watch-deploy.mjs --url <url>          watch one Vercel deployment by URL (from vercel deploy/redeploy)
//   node watch-deploy.mjs --project <name>     explicit Vercel project (default: linked .vercel/project.json)
//   node watch-deploy.mjs --domain <host>      explicit production domain to verify after READY
//   node watch-deploy.mjs --no-ci              skip GitHub Actions checks
//   node watch-deploy.mjs --ci                 require GitHub Actions checks even if .github/workflows is absent
//   node watch-deploy.mjs --timeout <min>      max wait time in minutes (default: 25)
//   node watch-deploy.mjs --find-timeout <min> max time to wait for a deploy/CI run to appear (default: 3)
//
// Exit 0: deployment (and CI, when present) passed and production is live.
// Exit 1: deployment or CI failed, or a READY production deploy is held behind an Instant Rollback.
// Exit 2: nothing failed, but watching could not complete (CLI missing, logged out, unlinked, timed out).

import { execFile } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const SAFE_REF = /^[A-Za-z0-9][A-Za-z0-9._/-]*$/;
const SAFE_SHA = /^[0-9a-fA-F]{7,40}$/;
const SAFE_PROJECT = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const SAFE_HOST = /^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/;

const SECRET_PATTERNS = [
  /-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----[\s\S]*?-----END [A-Z ]+PRIVATE KEY-----/g,
  /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g,
  /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b/g,
  /\bgithub_pat_[A-Za-z0-9_]{30,}\b/g,
  /\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{16,}\b/g,
  /\bwhsec_[A-Za-z0-9]{20,}\b/g,
  /\bsk-(?:ant-|proj-|svcacct-|admin-)?[A-Za-z0-9_-]{20,}\b/g,
  /\btt_live_[A-Za-z0-9_-]{16,}\b/g,
  /\bsb_secret_[A-Za-z0-9_-]{16,}\b/g,
  /\b(?:vercel_|vc[pk]_)[A-Za-z0-9]{20,}\b/g,
  /\bsntr[yu]s_[A-Za-z0-9_=-]{30,}\b/g,
  /\bnpm_[A-Za-z0-9]{24,}\b/g,
  /\b(Bearer\s+)[A-Za-z0-9._~+/=-]{16,}\b/gi,
  /\b((?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|rediss):\/\/[^\s:@/'"`]+:)[^\s@/'"`]+(@[^\s'"`]+)/gi,
];

/** Normalizes a URL or hostname to a lowercase host without protocol or path, or returns undefined if invalid. */
export function normalizeHost(raw) {
  if (!raw || typeof raw !== "string") return undefined;
  const host = raw.trim().replace(/^https?:\/\//i, "").replace(/[/?#].*$/, "").replace(/:\d+$/, "").toLowerCase();
  return SAFE_HOST.test(host) ? host : undefined;
}

/** Parses JSON from CLI output, tolerating non-JSON preamble/spinner lines before or after the payload. */
export function parseJson(text) {
  const trimmed = String(text ?? "").trim();
  if (!trimmed) throw new Error("empty JSON output");
  try {
    return JSON.parse(trimmed);
  } catch {
    const objStart = trimmed.indexOf("{");
    const arrStart = trimmed.indexOf("[");
    let start = -1;
    let end = -1;
    if (objStart !== -1 && (arrStart === -1 || objStart < arrStart)) {
      start = objStart;
      end = trimmed.lastIndexOf("}");
    } else if (arrStart !== -1) {
      start = arrStart;
      end = trimmed.lastIndexOf("]");
    }
    if (start !== -1 && end > start) return JSON.parse(trimmed.slice(start, end + 1));
    throw new Error("could not parse JSON from CLI output");
  }
}

/** Redacts likely secret values from log text before printing. */
export function redactSecrets(text) {
  let out = String(text ?? "");
  for (const re of SECRET_PATTERNS) {
    out = out.replace(re, (...m) => {
      // Preserve protocol/user prefix and @host for database URLs, or "Bearer " prefix.
      if (m.length >= 5 && typeof m[1] === "string" && typeof m[2] === "string") return `${m[1]}[REDACTED]${m[2]}`;
      if (m.length >= 4 && typeof m[1] === "string") return `${m[1]}[REDACTED]`;
      return "[REDACTED]";
    });
  }
  return out;
}

/** Parses CLI flags. Returns { opts } or { error }. */
export function parseArgs(argv) {
  const opts = {
    ref: undefined,
    sha: undefined,
    url: undefined,
    project: undefined,
    domain: undefined,
    ciMode: "auto", // "auto" | "force" | "skip"
    timeoutMin: 25,
    findTimeoutMin: 3,
    help: false,
  };
  const take = (i, flag) => {
    const v = argv[i + 1];
    if (!v || v.startsWith("-")) throw new Error(`missing value for ${flag}`);
    return v;
  };
  try {
    for (let i = 0; i < argv.length; i++) {
      const a = argv[i];
      if (a === "-h" || a === "--help") {
        opts.help = true;
      } else if (a === "--ref") {
        const v = take(i++, a);
        if (!SAFE_REF.test(v) || v.includes("..")) throw new Error(`invalid --ref: ${v}`);
        opts.ref = v;
      } else if (a === "--sha") {
        const v = take(i++, a);
        if (!SAFE_SHA.test(v)) throw new Error(`invalid --sha: ${v}`);
        opts.sha = v;
      } else if (a === "--url") {
        const v = normalizeHost(take(i++, a));
        if (!v) throw new Error("invalid --url");
        opts.url = v;
      } else if (a === "--project") {
        const v = take(i++, a);
        if (!SAFE_PROJECT.test(v)) throw new Error(`invalid --project: ${v}`);
        opts.project = v;
      } else if (a === "--domain") {
        const v = normalizeHost(take(i++, a));
        if (!v) throw new Error("invalid --domain");
        opts.domain = v;
      } else if (a === "--no-ci") {
        opts.ciMode = "skip";
      } else if (a === "--ci") {
        opts.ciMode = "force";
      } else if (a === "--timeout") {
        const n = Number(take(i++, a));
        if (!Number.isFinite(n) || n <= 0 || n > 120) throw new Error("invalid --timeout (expected 1..120 minutes)");
        opts.timeoutMin = n;
      } else if (a === "--find-timeout") {
        const n = Number(take(i++, a));
        if (!Number.isFinite(n) || n <= 0 || n > 30) throw new Error("invalid --find-timeout (expected 1..30 minutes)");
        opts.findTimeoutMin = n;
      } else {
        throw new Error(`unknown option: ${a}`);
      }
    }
    return { opts };
  } catch (err) {
    return { error: err instanceof Error ? err.message : String(err) };
  }
}

/** True when a Vercel alias is a per-branch preview alias (<project>-git-<branch>-<scope>.vercel.app). */
export function isBranchAlias(alias, projectName) {
  const host = normalizeHost(alias);
  if (!host || !host.endsWith(".vercel.app")) return false;
  if (projectName) {
    const prefix = `${projectName.toLowerCase()}-`;
    if (host.startsWith(prefix)) return host.slice(prefix.length).startsWith("git-");
  }
  return /-git-[a-z0-9-]+-[a-z0-9-]+\.vercel\.app$/.test(host);
}

/** Picks the primary production domain from a deployment's aliases, ignoring the immutable deployment URL and branch aliases. */
export function pickProductionDomain(aliases, deploymentUrl, projectName) {
  if (!Array.isArray(aliases) || aliases.length === 0) return undefined;
  const self = normalizeHost(deploymentUrl);
  const candidates = aliases
    .map((a) => normalizeHost(a))
    .filter((h) => Boolean(h) && h !== self && !isBranchAlias(h, projectName));
  if (candidates.length === 0) return undefined;
  const custom = candidates.find((h) => !h.endsWith(".vercel.app"));
  if (custom) return custom;
  if (projectName) {
    const exact = `${projectName.toLowerCase()}.vercel.app`;
    if (candidates.includes(exact)) return exact;
  }
  return candidates.sort((a, b) => a.length - b.length)[0];
}

/** Reads .vercel/project.json in cwd (read-only) to learn whether this folder is linked to Vercel. */
export function readLinkedProject(cwd) {
  const file = path.join(cwd, ".vercel", "project.json");
  if (!existsSync(file)) return undefined;
  try {
    const data = JSON.parse(readFileSync(file, "utf8"));
    if (data && typeof data === "object" && (data.projectId || data.projectName)) {
      return {
        projectId: typeof data.projectId === "string" ? data.projectId : undefined,
        projectName: typeof data.projectName === "string" ? data.projectName : undefined,
      };
    }
  } catch {
    // Malformed .vercel/project.json: treat as unlinked.
  }
  return undefined;
}

/** True when .github/workflows contains at least one .yml or .yaml workflow file. */
export function hasWorkflowFiles(cwd) {
  const dir = path.join(cwd, ".github", "workflows");
  if (!existsSync(dir)) return false;
  try {
    return readdirSync(dir, { withFileTypes: true }).some((e) => e.isFile() && /\.ya?ml$/i.test(e.name));
  } catch {
    return false;
  }
}

/** Formats key error lines and the tail of a failed build or CI log, with secrets redacted. */
export function formatFailureLog(title, text, keyPattern, tailLines) {
  const safe = redactSecrets(text);
  const lines = safe.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length === 0) return "";
  const key = [...new Set(lines.filter((l) => keyPattern.test(l)))].slice(-40);
  const parts = [];
  if (key.length) parts.push(`\n--- ${title}: key lines ---\n${key.join("\n")}`);
  parts.push(`\n--- ${title}: last ${Math.min(tailLines, lines.length)} lines ---\n${lines.slice(-tailLines).join("\n")}\n`);
  return parts.join("\n");
}

function summarizeError(err) {
  const raw = err?.stderr || err?.message || String(err);
  return redactSecrets(String(raw).trim().split(/\r?\n/).slice(-2).join(" "));
}

function isMissingBinary(err) {
  if (err?.code === "ENOENT") return true;
  const msg = `${err?.stderr ?? ""} ${err?.message ?? ""}`;
  return /is not recognized as an internal or external command|command not found|not found|ENOENT/i.test(msg);
}

function worst(codes) {
  return codes.includes(1) ? 1 : codes.includes(2) ? 2 : 0;
}

/** Default command runner using child_process.execFile (cross-platform, with vercel -> npx vercel fallback). */
function createDefaultRunner(cwd) {
  const isWin = process.platform === "win32";
  let vercelMode = "vercel"; // flips to "npx" if global vercel is absent
  const runCmd = async (cmd, args, useShell = false) => {
    const { stdout } = await execFileAsync(cmd, args, {
      cwd,
      maxBuffer: 64 * 1024 * 1024,
      shell: useShell,
    });
    return stdout;
  };
  return {
    git: (args) => runCmd("git", args, false),
    gh: (args) => runCmd("gh", args, false),
    vercel: async (args) => {
      const fullArgs = [...args, "--non-interactive", "--no-color"];
      if (vercelMode === "vercel") {
        try {
          return await runCmd("vercel", fullArgs, isWin);
        } catch (err) {
          if (!isMissingBinary(err)) throw err;
          vercelMode = "npx";
        }
      }
      return runCmd("npx", ["--yes", "vercel", ...fullArgs], isWin);
    },
  };
}

/** Watches a Vercel deployment and (when present) GitHub Actions CI runs to completion. */
export async function watchDeploy(opts, deps = {}) {
  const cwd = deps.cwd ?? process.cwd();
  const runner = deps.runner ?? createDefaultRunner(cwd);
  const sleep = deps.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
  const now = deps.now ?? (() => Date.now());
  const write = deps.write ?? ((line) => console.log(line));
  const pollFindMs = deps.pollFindMs ?? 10_000;
  const pollWaitMs = deps.pollWaitMs ?? 15_000;
  const findTimeoutMs = deps.findTimeoutMs ?? opts.findTimeoutMin * 60_000;
  const waitTimeoutMs = deps.waitTimeoutMs ?? opts.timeoutMin * 60_000;
  const domainTimeoutMs = deps.domainTimeoutMs ?? Math.min(90_000, findTimeoutMs);
  const hasWorkflows = deps.hasWorkflows ?? hasWorkflowFiles;
  const readLinked = deps.readLinked ?? readLinkedProject;

  const log = (tag, line) => write(`[${tag}] ${line}`);

  async function poll(find, what, timeoutMs = findTimeoutMs) {
    const until = now() + timeoutMs;
    for (;;) {
      const found = await find();
      if (found !== undefined) return found;
      if (now() >= until) return undefined;
      log(what, `not ready yet; checking again in ${Math.round(pollFindMs / 1000)} s`);
      await sleep(pollFindMs);
    }
  }

  async function resolveSha() {
    if (opts.sha) return opts.sha;
    if (opts.url) return undefined;
    if (opts.ref) {
      await runner.git(["fetch", "--quiet", "origin", opts.ref]);
      return (await runner.git(["rev-parse", `origin/${opts.ref}`])).trim();
    }
    return (await runner.git(["rev-parse", "HEAD"])).trim();
  }

  async function verifyProductionLive(url, info, projectArg, projectName) {
    // Case 1: explicit --domain
    if (opts.domain) {
      const serving = await poll(async () => {
        const live = parseJson(await runner.vercel(["inspect", opts.domain, "--json"]));
        return normalizeHost(live?.url) === url ? opts.domain : undefined;
      }, "vercel", domainTimeoutMs);
      if (serving) {
        log("vercel", `passed: live in production at https://${serving}`);
        return 0;
      }
      log("vercel", `READY, but https://${opts.domain} still serves an older deployment (production domains stay put after an Instant Rollback).`);
      log("vercel", `Once the fix is checked, put it live: npx vercel promote ${url}`);
      return 1;
    }

    // Case 2: auto-detect production alias on the deployment
    let domain = pickProductionDomain(info?.aliases, url, projectName);
    if (!domain) {
      domain = await poll(async () => {
        const fresh = parseJson(await runner.vercel(["inspect", url, "--json"]));
        return pickProductionDomain(fresh?.aliases, url, projectName);
      }, "vercel", Math.min(60_000, domainTimeoutMs));
    }

    if (domain) {
      const serving = await poll(async () => {
        const live = parseJson(await runner.vercel(["inspect", domain, "--json"]));
        return normalizeHost(live?.url) === url ? domain : undefined;
      }, "vercel", Math.min(45_000, domainTimeoutMs));
      if (serving) {
        log("vercel", `passed: live in production at https://${serving}`);
        return 0;
      }
      log("vercel", `READY, but https://${domain} still serves an older deployment (production domains stay put after an Instant Rollback).`);
      log("vercel", `Once the fix is checked, put it live: npx vercel promote ${url}`);
      return 1;
    }

    // No production alias appeared on this deployment: check whether an older READY production deployment holds one (Instant Rollback).
    try {
      const lsArgs = ["ls", ...(projectArg ? [projectArg] : []), "--prod", "--json"];
      const { deployments = [] } = parseJson(await runner.vercel(lsArgs));
      const older = deployments.find((d) => normalizeHost(d?.url) && normalizeHost(d.url) !== url && (d.state === "READY" || d.readyState === "READY"));
      if (older) {
        const olderInfo = parseJson(await runner.vercel(["inspect", normalizeHost(older.url), "--json"]));
        const heldDomain = pickProductionDomain(olderInfo?.aliases, older.url, projectName);
        if (heldDomain) {
          const live = parseJson(await runner.vercel(["inspect", heldDomain, "--json"]));
          if (normalizeHost(live?.url) !== url) {
            log("vercel", `READY, but https://${heldDomain} still serves an older deployment (production domains stay put after an Instant Rollback).`);
            log("vercel", `Once the fix is checked, put it live: npx vercel promote ${url}`);
            return 1;
          }
          log("vercel", `passed: live in production at https://${heldDomain}`);
          return 0;
        }
      }
    } catch {
      // Fallback gracefully if listing older deployments fails.
    }

    log("vercel", `passed: READY in production at https://${url}`);
    return 0;
  }

  async function watchVercel(url, sha) {
    const linked = readLinked(cwd);
    const projectArg = opts.project;
    let projectName = opts.project ?? linked?.projectName;

    try {
      if (!url) {
        const lsArgs = ["ls", ...(projectArg ? [projectArg] : []), "--meta", `githubCommitSha=${sha}`, "--json"];
        const found = await poll(async () => {
          const { deployments = [] } = parseJson(await runner.vercel(lsArgs));
          const sorted = [...deployments].sort((a, b) => (b?.createdAt ?? 0) - (a?.createdAt ?? 0));
          const match = projectName ? sorted.find((d) => d?.name === projectName) ?? sorted[0] : sorted[0];
          return match?.url ? { url: normalizeHost(match.url), name: match.name } : undefined;
        }, "vercel");
        url = found?.url;
        if (!projectName && typeof found?.name === "string") projectName = found.name;
      }
      if (!url) {
        const hint = !linked && !projectArg
          ? ' (run "npx vercel link" or pass --project <name>, or check vercel.json deploymentEnabled/ignoreCommand)'
          : " (check vercel.json deploymentEnabled or ignoreCommand)";
        log("vercel", `no deployment of ${sha.slice(0, 7)} after ${opts.findTimeoutMin} min${hint}`);
        return 2;
      }

      const until = now() + waitTimeoutMs;
      let last = "";
      for (;;) {
        const info = parseJson(await runner.vercel(["inspect", url, "--json"]));
        const state = info?.readyState ?? info?.state ?? "UNKNOWN";
        const target = info?.target ?? "preview";
        if (!projectName && typeof info?.name === "string") projectName = info.name;
        if (state !== last) log("vercel", `${state} https://${url} (${target})`);
        last = state;

        if (state === "READY") {
          if (target !== "production") {
            log("vercel", `passed: preview ready at https://${url}`);
            return 0;
          }
          return await verifyProductionLive(url, info, projectArg ?? projectName, projectName);
        }

        if (state === "ERROR" || state === "CANCELED") {
          const text = await runner.vercel(["inspect", url, "--logs"]).catch((err) => `${err?.stdout ?? ""}\n${err?.stderr ?? ""}`);
          if (state === "CANCELED" && /Ignored Build Step/i.test(text)) {
            log("vercel", "CANCELED (skipped intentionally by Ignored Build Step; previous deployment keeps serving)");
            return 0;
          }
          log("vercel", `${state}: the previous deployment keeps serving. Full log: npx vercel inspect ${url} --logs`);
          const formatted = formatFailureLog("Vercel build", text, /\[db\]|error|failed|cannot|exited with|typeerror|syntaxerror/i, 120);
          if (formatted) write(formatted);
          return 1;
        }

        if (now() >= until) {
          log("vercel", `still ${state} after ${opts.timeoutMin} min: npx vercel inspect ${url}`);
          return 2;
        }
        await sleep(pollWaitMs);
      }
    } catch (err) {
      log("vercel", `could not watch (is the Vercel CLI logged in via "npx vercel login"?): ${summarizeError(err)}`);
      return 2;
    }
  }

  async function watchCi(sha) {
    if (opts.ciMode === "skip") return 0;
    if (opts.ciMode === "auto" && !hasWorkflows(cwd)) {
      log("ci", "no .github/workflows found; skipping GitHub Actions watch");
      return 0;
    }
    try {
      const runs = await poll(async () => {
        const list = parseJson(await runner.gh(["run", "list", "--commit", sha, "--event", "push", "--json", "databaseId,workflowName,url"]));
        return Array.isArray(list) && list.length > 0 ? list : undefined;
      }, "ci");
      if (!runs) {
        log("ci", `no push-triggered GitHub Actions run for ${sha.slice(0, 7)} after ${opts.findTimeoutMin} min (pass --no-ci if workflows do not run on push)`);
        return 2;
      }
      const codes = await Promise.all(
        runs.map(async ({ databaseId, workflowName, url }) => {
          const until = now() + waitTimeoutMs;
          for (;;) {
            const { status, conclusion } = parseJson(await runner.gh(["run", "view", String(databaseId), "--json", "status,conclusion"]));
            if (status === "completed") {
              if (conclusion === "success" || conclusion === "skipped") {
                log("ci", `passed: ${workflowName}`);
                return 0;
              }
              log("ci", `${conclusion}: ${workflowName} ${url ?? ""}`.trim());
              const text = await runner.gh(["run", "view", String(databaseId), "--log-failed"]).catch((err) => `${err?.stdout ?? ""}`);
              const messages = String(text)
                .split(/\r?\n/)
                .map((l) => l.split("\t").slice(2).join("\t").replace(/^\S+Z /, ""));
              const formatted = formatFailureLog(`CI ${workflowName}`, messages.join("\n"), /not ok|✖|AssertionError|error TS|Error:|##\[error\]|failed/i, 60);
              if (formatted) write(formatted);
              return 1;
            }
            if (now() >= until) {
              log("ci", `${workflowName} still ${status} after ${opts.timeoutMin} min: ${url ?? ""}`.trim());
              return 2;
            }
            await sleep(pollWaitMs);
          }
        }),
      );
      return worst(codes);
    } catch (err) {
      log("ci", `could not watch GitHub Actions (is gh installed and logged in?): ${summarizeError(err)}`);
      return 2;
    }
  }

  let sha;
  try {
    sha = await resolveSha();
  } catch (err) {
    log("deploy", `could not resolve commit: ${summarizeError(err)}`);
    return 2;
  }

  if (sha) log("deploy", `watching ${sha.slice(0, 7)}: Vercel deployment${opts.ciMode === "skip" ? "" : " and GitHub Actions (if configured)"}`);
  else log("deploy", `watching Vercel deployment https://${opts.url}`);

  const code = worst(await Promise.all([watchVercel(opts.url, sha), sha ? watchCi(sha) : 0]));
  log("deploy", ["everything passed", "FAILED: fix the root cause and redeploy (see am-build/references/deploy-watch.md)", "could not watch everything"][code]);
  return code;
}

function usage() {
  console.log(
    [
      "Usage: node watch-deploy.mjs [options]",
      "  --ref <branch>        Watch origin/<branch> (e.g. --ref main)",
      "  --sha <commit>        Watch a specific commit SHA",
      "  --url <url>           Watch one Vercel deployment URL",
      "  --project <name>      Vercel project name (default: .vercel/project.json)",
      "  --domain <host>       Production domain to verify after READY",
      "  --no-ci / --ci        Skip or force GitHub Actions watching",
      "  --timeout <min>       Max wait in minutes (default: 25)",
      "  --find-timeout <min>  Max minutes to wait for deploy/CI to appear (default: 3)",
    ].join("\n"),
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { opts, error } = parseArgs(process.argv.slice(2));
  if (error) {
    console.error(`[deploy] ${error}`);
    usage();
    process.exit(2);
  }
  if (opts.help) {
    usage();
    process.exit(0);
  }
  watchDeploy(opts).then(
    (code) => {
      process.exitCode = code;
    },
    (err) => {
      console.log(`[deploy] could not start watching: ${summarizeError(err)}`);
      process.exitCode = 2;
    },
  );
}
