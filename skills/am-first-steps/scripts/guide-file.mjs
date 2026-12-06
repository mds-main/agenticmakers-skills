#!/usr/bin/env node
// Agentic Makers guide file: installs or updates the guide inside a coding agent's global instructions file
// (~/.claude/CLAUDE.md, ~/.codex/AGENTS.md…) without retyping it, and checks it byte for byte.
// No dependencies, no network: the guide comes from a file you downloaded (https://agenticmakers.app/guide/<lang>/wrapped.md).
// It only writes the instructions file you name and one backup copy next to it.
//
//   node guide-file.mjs status --file <instructions file>
//       What is installed: version, language, SHA-256 of the guide text, date of the last update check. Read-only.
//   node guide-file.mjs apply --file <instructions file> --block <wrapped.md> --sha256 <expected hash>
//       Checks the downloaded guide against the expected hash (from https://agenticmakers.app/install.md),
//       backs the file up (never overwriting an earlier backup), replaces the old guide between GUIDE START and
//       GUIDE END (or adds it at the end), writes today's update-check line, then re-reads the file and verifies it.
//   node guide-file.mjs stamp --file <instructions file>
//       Only refreshes the date of the last update check (when the guide is already the latest).
//
// Exit codes: 0 ok · 1 usage · 2 hash mismatch (nothing written) · 3 file looks damaged (nothing written).
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const START = "<!-- GUIDE START";
const END = "<!-- GUIDE END -->";
const STAMP = "Agentic Makers guide - last update check: ";

const [command, ...rest] = process.argv.slice(2);
const opts = {};
for (let i = 0; i < rest.length; i += 2) opts[rest[i]?.replace(/^--/, "")] = rest[i + 1];

function fail(code, message) {
  console.log(JSON.stringify({ ok: false, error: message }, null, 2));
  process.exit(code);
}

function expandHome(p) {
  if (!p) return p;
  if (p === "~" || p.startsWith("~/") || p.startsWith("~\\")) return path.join(os.homedir(), p.slice(2));
  return p;
}

const sha256 = (text) => createHash("sha256").update(Buffer.from(text, "utf8")).digest("hex");

function today() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Splits a file into before / guide block / after. Works with LF and CRLF files. */
function parse(text) {
  const lines = text.split("\n");
  const startIdx = lines.findIndex((l) => l.trimStart().startsWith(START));
  const endIdx = startIdx >= 0 ? lines.findIndex((l, i) => i > startIdx && l.trim() === END) : -1;
  if (startIdx < 0) return { found: false, damaged: lines.some((l) => l.trim() === END) };
  if (endIdx < 0) return { found: true, damaged: true };
  let afterIdx = endIdx + 1;
  const stampMatch = lines[afterIdx] !== undefined ? new RegExp(`^${STAMP}(\\d{4}-\\d{2}-\\d{2})\\s*$`).exec(lines[afterIdx].replace(/\r$/, "")) : null;
  if (stampMatch) afterIdx += 1;
  const marker = lines[startIdx].replace(/\r$/, "");
  const meta = /v(\d+(?:\.\d+){1,2})\s*·\s*([a-z]{2})\s*-->/.exec(marker);
  const inner = lines.slice(startIdx + 1, endIdx).map((l) => l.replace(/\r$/, "")).join("\n") + "\n";
  return {
    found: true,
    damaged: false,
    marker,
    version: meta ? meta[1] : null,
    lang: meta ? meta[2] : null,
    inner,
    stamp: stampMatch ? stampMatch[1] : null,
    before: lines.slice(0, startIdx).join("\n"),
    after: lines.slice(afterIdx).join("\n"),
  };
}

function status(file) {
  if (!existsSync(file)) return { ok: true, file, exists: false, installed: false };
  const text = readFileSync(file, "utf8");
  const p = parse(text);
  if (!p.found) return { ok: true, file, exists: true, installed: false, otherBytes: Buffer.byteLength(text), damaged: p.damaged };
  if (p.damaged) return { ok: true, file, exists: true, installed: true, damaged: true };
  return {
    ok: true,
    file,
    exists: true,
    installed: true,
    damaged: false,
    version: p.version,
    lang: p.lang,
    guideSha256: sha256(p.inner),
    lastUpdateCheck: p.stamp,
    otherBytes: Buffer.byteLength(p.before) + Buffer.byteLength(p.after),
  };
}

/** A backup path that never overwrites an earlier one: file.bak, then file.v<old>.bak, then a dated name. */
function backupPath(file, oldVersion) {
  const candidates = [`${file}.bak`, `${file}.v${oldVersion ?? "old"}.bak`];
  for (const c of candidates) if (!existsSync(c)) return c;
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\..+$/, "");
  return `${file}.${stamp}.bak`;
}

function joinParts(before, block, after) {
  const head = before.replace(/\s+$/, "");
  const tail = after.replace(/^\s+/, "");
  return `${head ? `${head}\n\n` : ""}${block}${tail ? `\n${tail}` : ""}`;
}

function apply(file, blockFile, expected) {
  if (!blockFile || !expected) fail(1, "apply needs --file, --block and --sha256");
  const blockPath = expandHome(blockFile);
  if (!existsSync(blockPath)) fail(1, `downloaded guide not found: ${blockPath}`);
  const blockText = readFileSync(blockPath, "utf8").replace(/\r\n/g, "\n");
  const block = parse(blockText);
  if (!block.found || block.damaged) fail(3, "the downloaded file is not a wrapped guide (GUIDE START … GUIDE END); download it again");
  if (sha256(block.inner) !== expected.toLowerCase()) fail(2, "the downloaded guide does not match the expected SHA-256; download it again (nothing was written)");
  const wrapped = `${block.marker}\n${block.inner}${END}\n${STAMP}${today()}\n`;

  const exists = existsSync(file);
  const old = exists ? readFileSync(file, "utf8") : "";
  const current = exists ? parse(old) : { found: false, damaged: false };
  if (current.damaged) fail(3, "the instructions file has a GUIDE START line without GUIDE END (or the reverse); show it to the user and fix it together (nothing was written)");

  const next = current.found ? joinParts(current.before, wrapped, current.after) : joinParts(old, wrapped, "");
  let backup = null;
  if (exists && next !== old) {
    backup = backupPath(file, current.found ? current.version : null);
    copyFileSync(file, backup);
  }
  if (!exists) mkdirSync(path.dirname(file), { recursive: true });
  if (next !== old) writeFileSync(file, next, "utf8");

  const check = parse(readFileSync(file, "utf8"));
  const verified = check.found && !check.damaged && sha256(check.inner) === expected.toLowerCase();
  if (!verified) fail(3, `the file did not verify after writing; restore the backup (${backup ?? "none"}) and try again`);
  return {
    ok: true,
    file,
    action: !exists ? "created" : current.found ? (current.version === block.version ? "refreshed" : "updated") : "added",
    from: current.found ? current.version : null,
    to: block.version,
    lang: block.lang,
    backup,
    guideSha256: expected.toLowerCase(),
    lastUpdateCheck: check.stamp,
    verified,
  };
}

function stamp(file) {
  if (!existsSync(file)) fail(1, `not found: ${file}`);
  const old = readFileSync(file, "utf8");
  const p = parse(old);
  if (!p.found || p.damaged) fail(3, "no complete Agentic Makers guide in this file; run the full setup instead");
  const block = `${p.marker}\n${p.inner}${END}\n${STAMP}${today()}\n`;
  const next = joinParts(p.before, block, p.after);
  if (next !== old) writeFileSync(file, next, "utf8");
  return { ok: true, file, version: p.version, lastUpdateCheck: today() };
}

const file = expandHome(opts.file);
if (!["status", "apply", "stamp"].includes(command) || !file) {
  fail(1, "usage: node guide-file.mjs status|apply|stamp --file <instructions file> [--block <wrapped.md> --sha256 <hash>]");
}
const result = command === "status" ? status(file) : command === "apply" ? apply(file, opts.block, opts.sha256) : stamp(file);
console.log(JSON.stringify(result, null, 2));
