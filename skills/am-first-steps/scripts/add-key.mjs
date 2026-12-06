#!/usr/bin/env node
// Agentic Makers key window: the person pastes a provider key into their computer's own hidden-input window; the key
// is saved in .env.local (and, if asked, in Vercel as a Secret) without ever passing through the agent or the chat.
// Never prints the value. No dependencies, no network of its own (Vercel gets the value through its own CLI, on stdin).
//
//   node add-key.mjs NAME                                  window → .env.local (and NAME= in .env.example)
//   node add-key.mjs NAME --vercel production,preview      also saved in Vercel as a Secret
//   node add-key.mjs NAME --prompt "Paste your OMDb key"   the window's text, in the person's language
//   node add-key.mjs NAME --starts-with tt_live_           refuse a paste that doesn't look like this key
//
// The window waits up to 9 minutes: run it with a 10-minute timeout. Exit codes: 0 saved; 1 cancelled or empty;
// 2 refused before asking (bad name, .env.local not git-ignored, bad environment); 3 no window available here
// (use the editor way in references/keys.md); 4 the paste doesn't look like a key; 5 saved locally, Vercel failed.
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const argv = process.argv.slice(2);
const opt = (flag) => {
  const i = argv.indexOf(flag);
  return i >= 0 ? argv[i + 1] : undefined;
};
const name = argv[0];
const prompt = opt("--prompt") ?? `Paste the value for ${name} and click OK.`;
const title = opt("--title") ?? "Agentic Makers: private key";
const startsWith = opt("--starts-with");
const vercelEnvs = (opt("--vercel") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
const WAIT_SECONDS = 540;

function stop(code, message) {
  console.log(message);
  process.exit(code);
}

// 1. Refuse before asking anything.
if (!name || !/^[A-Z][A-Z0-9_]*$/.test(name)) stop(2, "Give the variable name first, in capitals (e.g. OMDB_API_KEY). Nothing was asked or saved.");
if (/^(NEXT_PUBLIC_|VITE_|PUBLIC_|EXPO_PUBLIC_|REACT_APP_|NUXT_PUBLIC_|GATSBY_)/.test(name)) {
  stop(2, `${name} has a public prefix, so it would reach every visitor's browser: a key never does. Nothing was asked or saved.`);
}
const badEnv = vercelEnvs.find((e) => e !== "production" && e !== "preview");
if (badEnv) stop(2, `--vercel takes production and/or preview (development uses .env.local), not "${badEnv}". Nothing was asked or saved.`);

function envLocalIgnored() {
  const res = spawnSync("git", ["check-ignore", "-q", ".env.local"], { cwd: root });
  if (res.status === 0) return true;
  if (res.status === 1) return false;
  // Not a Git repository (or no Git): fall back to reading .gitignore.
  const gi = path.join(root, ".gitignore");
  if (!existsSync(gi)) return false;
  return readFileSync(gi, "utf8").split(/\r?\n/).some((l) => /^\/?\.env(\*|\.local|\*\.local)?\s*$/.test(l.trim()) && l.trim() !== ".env");
}
if (!envLocalIgnored()) stop(2, "`.env.local` isn't git-ignored yet: add `.env*` and `!.env.example` to .gitignore first. Nothing was asked or saved.");

// 2. The computer's own window, with the typing hidden. The value only ever lives in this process's memory.
function askMac() {
  const script = [
    "on run argv",
    `set r to display dialog (item 1 of argv) default answer "" with hidden answer with title (item 2 of argv) buttons {"Cancel", "OK"} default button "OK" cancel button "Cancel" giving up after ${WAIT_SECONDS}`,
    'if gave up of r then return ""',
    "return text returned of r",
    "end run",
  ];
  return spawnSync("osascript", [...script.flatMap((l) => ["-e", l]), prompt, title], { encoding: "utf8" });
}

function askWindows() {
  const ps = `
Add-Type -AssemblyName System.Windows.Forms
$f = New-Object Windows.Forms.Form; $f.Text = $env:AM_TITLE; $f.Width = 480; $f.Height = 180
$f.StartPosition = 'CenterScreen'; $f.TopMost = $true; $f.FormBorderStyle = 'FixedDialog'; $f.MaximizeBox = $false; $f.MinimizeBox = $false
$l = New-Object Windows.Forms.Label; $l.Text = $env:AM_PROMPT; $l.SetBounds(12, 12, 440, 36)
$t = New-Object Windows.Forms.TextBox; $t.UseSystemPasswordChar = $true; $t.SetBounds(12, 52, 440, 24)
$ok = New-Object Windows.Forms.Button; $ok.Text = 'OK'; $ok.DialogResult = 'OK'; $ok.SetBounds(296, 92, 75, 28)
$no = New-Object Windows.Forms.Button; $no.Text = 'Cancel'; $no.DialogResult = 'Cancel'; $no.SetBounds(377, 92, 75, 28)
$f.Controls.AddRange(@($l, $t, $ok, $no)); $f.AcceptButton = $ok; $f.CancelButton = $no
$tm = New-Object Windows.Forms.Timer; $tm.Interval = ${WAIT_SECONDS * 1000}; $tm.Add_Tick({ $f.Close() }); $tm.Start()
if ($f.ShowDialog() -eq 'OK') { [Console]::Out.Write($t.Text) } else { exit 1 }`;
  const encoded = Buffer.from(ps, "utf16le").toString("base64");
  return spawnSync("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-EncodedCommand", encoded], {
    encoding: "utf8",
    env: { ...process.env, AM_PROMPT: prompt, AM_TITLE: title },
  });
}

function askLinux() {
  const z = spawnSync("zenity", ["--entry", "--hide-text", `--title=${title}`, `--text=${prompt}`, `--timeout=${WAIT_SECONDS}`], { encoding: "utf8" });
  if (!z.error) return z;
  return spawnSync("kdialog", ["--title", title, "--password", prompt], { encoding: "utf8" });
}

const res = process.platform === "darwin" ? askMac() : process.platform === "win32" ? askWindows() : askLinux();
if (res.error) stop(3, "No private window is available on this computer: use the editor way (am-first-steps/references/keys.md). Nothing was saved.");
if (res.status !== 0) stop(1, "The window was closed without a key. Nothing was saved.");

let value = (res.stdout ?? "").replace(/\r?\n$/, "").trim();
if (/^(["']).*\1$/.test(value)) value = value.slice(1, -1);
if (!value) stop(1, "Nothing was pasted. Nothing was saved.");
if (/[\s"'\\`$]/.test(value)) stop(4, "That doesn't look like a key (it has spaces, quotes or line breaks). Nothing was saved: copy it again and retry.");
if (startsWith && !value.startsWith(startsWith)) stop(4, `That doesn't start with ${startsWith}, so it may be something else. Nothing was saved: copy the key again and retry.`);

// 3. Save it locally: replace the line or add it, keep everything else, owner-only permissions.
const envFile = path.join(root, ".env.local");
const lines = existsSync(envFile) ? readFileSync(envFile, "utf8").split(/\r?\n/) : [];
if (lines.at(-1) === "") lines.pop();
const at = lines.findIndex((l) => new RegExp(`^(export\\s+)?${name}\\s*=`).test(l));
if (at >= 0) lines[at] = `${name}=${value}`;
else lines.push(`${name}=${value}`);
writeFileSync(envFile, `${lines.join("\n")}\n`, { mode: 0o600 });
chmodSync(envFile, 0o600);

// The name (never the value) goes in .env.example, so the next person knows it's needed.
const example = path.join(root, ".env.example");
const exampleText = existsSync(example) ? readFileSync(example, "utf8") : "";
if (!new RegExp(`^${name}=`, "m").test(exampleText)) {
  writeFileSync(example, `${exampleText}${exampleText && !exampleText.endsWith("\n") ? "\n" : ""}${name}=\n`);
}

const summary = { name, local: ".env.local", length: value.length, vercel: [] };

// 4. Vercel, as a Secret, through its own CLI with the value on stdin (never on the command line).
if (vercelEnvs.length > 0) {
  const target = vercelEnvs.join(",");
  const v = spawnSync("npx", ["vercel", "env", "add", name, target, "--sensitive", "--force", "--yes"], {
    cwd: root,
    input: value,
    encoding: "utf8",
    shell: process.platform === "win32",
  });
  const said = `${v.stdout ?? ""}\n${v.stderr ?? ""}`.split(value).join("[hidden]");
  if (v.error || v.status !== 0) {
    console.log(JSON.stringify(summary, null, 2));
    stop(5, `Saved on this computer, but Vercel didn't take it (${target}). Vercel said:\n${said.trim().split("\n").slice(-6).join("\n")}`);
  }
  summary.vercel = vercelEnvs;
}

console.log(JSON.stringify(summary, null, 2));
console.log(`${name} saved${summary.vercel.length ? ` on this computer and in Vercel (${summary.vercel.join(", ")})` : " on this computer"}. The value was never shown.`);
