#!/usr/bin/env node
// Agentic Makers model picker: which Tokentide text models an app may use, from Tokentide's daily Pareto frontier.
// It keeps only frontier models inside the chart's most attractive quadrant (the upper-left zone of the dashboard at
// https://tokentide.app/app/pareto: the most intelligence for the price), cheapest first, with the values for
// AI_MODEL, AI_FALLBACK_MODELS and AI_GATEWAY_MODEL. No dependencies, no network of its own, writes nothing.
//
//   node pick-models.mjs pareto.json                          every pick and the environment values to use
//   node pick-models.mjs pareto.json --needs json_schema,tools  only models with all these capabilities
//   node pick-models.mjs pareto.json --privacy private        only Private and TEE models, never Anonymized ones
//   node pick-models.mjs pareto.json --basis lowtide          price axis: standard (default), lowtide or list
//   node pick-models.mjs pareto.json --gateway gateway.json   adds each model's id on Vercel AI Gateway
//   node pick-models.mjs - --needs tools < pareto.json        the frontier JSON on stdin
//
// pareto.json: the answer of GET https://api.tokentide.app/v1/models/pareto?include_dominated=true (your key, never
// printed), or of the Tokentide connector's get_pareto_models with include_dominated (text around the JSON is fine).
// gateway.json: the answer of GET https://ai-gateway.vercel.sh/v1/models (public).
// Capabilities: code, reasoning, vision, tools, json_schema, web_search, e2ee.
// E2EE models only work with client-side encryption, streaming and no fallback, so they are left out unless asked for
// (--privacy e2ee or --needs e2ee).
//
// The zone is the one Tokentide's chart draws: with every scored model of the slice on a log price axis (from the
// cheapest minus 0.14 decades to the dearest plus 0.16) and a score axis (rounded to fives around the lowest and
// highest scores), it is the left 56% of the price axis and the top 58% of the score axis.
// Exit codes: 0 picks found; 1 no frontier model in the zone for these needs; 2 bad input.
import { readFileSync } from "node:fs";

const argv = process.argv.slice(2);
const opt = (flag) => {
  const i = argv.indexOf(flag);
  return i >= 0 ? argv[i + 1] : undefined;
};
const FLAGS = new Set(["--needs", "--privacy", "--basis", "--gateway"]);
const positional = argv.filter((a, i) => !FLAGS.has(a) && !FLAGS.has(argv[i - 1]));
const CAPABILITIES = ["code", "reasoning", "vision", "tools", "json_schema", "web_search", "e2ee"];
const PRIVACY_RANK = { anonymized: 0, private: 1, tee: 2, e2ee: 3 };

function stop(code, message, extra = {}) {
  console.log(JSON.stringify({ ok: false, message, ...extra }, null, 2));
  process.exit(code);
}

// Accept raw JSON or a text answer that wraps it (a connector's reply): the outermost {...}.
function readJson(file, what) {
  let text;
  try {
    text = file === "-" ? readFileSync(0, "utf8") : readFileSync(file, "utf8");
  } catch {
    stop(2, `Couldn't read ${what} (${file}).`);
  }
  if (/\[Truncated/i.test(text)) stop(2, `${what} was cut off (connectors shorten long answers): save the API's answer to a file instead.`);
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) stop(2, `${what} holds no JSON object.`);
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    stop(2, `${what} isn't valid JSON.`);
  }
}

if (positional.length !== 1) stop(2, "Give one Pareto frontier file (or - for stdin): node pick-models.mjs pareto.json [--needs …] [--privacy …] [--gateway gateway.json]");
const needs = (opt("--needs") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
const unknown = needs.find((n) => !CAPABILITIES.includes(n));
if (unknown) stop(2, `Unknown capability "${unknown}": use ${CAPABILITIES.join(", ")}.`);
const privacy = opt("--privacy") ?? "all";
if (!["all", "private", "e2ee"].includes(privacy)) stop(2, `--privacy takes all, private or e2ee, not "${privacy}".`);

const frontierJson = readJson(positional[0], "The Pareto frontier");
if (frontierJson.error) stop(2, `Tokentide answered with an error: ${frontierJson.error.code ?? ""} ${frontierJson.error.message ?? ""}`.trim());
if (!Array.isArray(frontierJson.data)) stop(2, "That isn't a Pareto frontier answer (no data list): call GET /v1/models/pareto?include_dominated=true.");
const basis = opt("--basis") ?? frontierJson.filters?.cost_basis ?? "standard";
if (!["standard", "lowtide", "list"].includes(basis)) stop(2, `--basis takes standard, lowtide or list, not "${basis}".`);

const num = (v) => (v === null || v === undefined || v === "" ? NaN : Number(v));
const wantsE2ee = privacy === "e2ee" || needs.includes("e2ee");
const allowedTier = (tier) => privacy === "all" || (privacy === "private" ? tier !== "anonymized" : tier === "e2ee");
const isE2ee = (m) => m.privacy_tier === "e2ee" || m.capabilities?.e2ee === true || /^e2ee-/.test(m.id);

// 1. The slice: scored models with every needed capability, in the privacy range, priced on this basis.
const slice = [];
for (const m of frontierJson.data) {
  const score = num(m.intelligence_score);
  const p = m.pricing ?? {};
  const cost = num(p[`${basis}_blended_per_1m_usd`]);
  if (!m.id || !Number.isFinite(score) || !Number.isFinite(cost)) continue;
  if (basis === "lowtide" && p.lowtide_eligible === false) continue;
  if (!allowedTier(m.privacy_tier) || (isE2ee(m) && !wantsE2ee)) continue;
  if (!needs.every((n) => m.capabilities?.[n] === true)) continue;
  slice.push({
    id: m.id,
    name: m.name ?? m.id,
    creator: m.creator ?? null,
    privacy: m.privacy_tier ?? null,
    score,
    costPer1m: cost,
    capabilities: CAPABILITIES.filter((c) => m.capabilities?.[c] === true),
    contextLength: m.context_length ?? null,
    frontier: 0,
  });
}
if (slice.length === 0) stop(1, "No scored model has all of these needs in this privacy range.", { needs, privacy });

// 2. The Pareto frontier of the slice, as Tokentide computes it: cheapest first, each model smarter than every cheaper one.
const byCost = [...slice].sort((a, b) => a.costPer1m - b.costPer1m || b.score - a.score || a.id.localeCompare(b.id));
let best = -Infinity;
let bestCost = -1;
let rank = 0;
for (const m of byCost) {
  if (m.score > best) {
    rank += 1;
    m.frontier = rank;
    best = m.score;
    bestCost = m.costPer1m;
  } else if (m.costPer1m === bestCost && m.score === best) {
    m.frontier = rank;
  }
}

// 3. The most attractive quadrant, with the chart's own axes.
const plotted = slice.map((m) => Math.max(0.005, m.costPer1m));
const lo = Math.log10(Math.min(...plotted)) - 0.14;
const hi = Math.max(lo + 0.5, Math.log10(Math.max(...plotted)) + 0.16);
const maxCost = 10 ** (lo + 0.56 * (hi - lo));
const scores = slice.map((m) => m.score);
const yMin = Math.max(0, 5 * Math.floor((Math.min(...scores) - 4) / 5));
const yMax = Math.min(100, Math.max(yMin + 15, 5 * Math.ceil((Math.max(...scores) + 4) / 5)));
const minScore = yMax - 0.58 * (yMax - yMin);
const inZone = (m) => Math.max(0.005, m.costPer1m) <= maxCost && m.score >= minScore;

// 4. The same model on Vercel AI Gateway, matched by id or name (the fallback provider's id differs).
const norm = (s) => String(s ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
let gatewayIndex = null;
if (opt("--gateway")) {
  const gw = readJson(opt("--gateway"), "The Vercel AI Gateway model list");
  if (!Array.isArray(gw.data)) stop(2, "The Gateway file isn't a model list (no data): download GET https://ai-gateway.vercel.sh/v1/models.");
  gatewayIndex = new Map();
  for (const g of gw.data) {
    if (!g.id || (g.type && g.type !== "language")) continue;
    const [owner, model] = g.id.includes("/") ? g.id.split("/", 2) : ["", g.id];
    for (const key of [norm(model), norm(owner + model), norm(g.name), norm(owner + g.name)]) {
      if (key && !gatewayIndex.has(key)) gatewayIndex.set(key, g.id);
    }
  }
}
const gatewayId = (m) => {
  if (!gatewayIndex) return undefined;
  const bare = m.id.replace(/^(e2ee|tee)-/, "");
  for (const key of [norm(bare), norm(m.name), norm(`${m.creator ?? ""}${m.name}`)]) {
    if (gatewayIndex.has(key)) return gatewayIndex.get(key);
  }
  return null;
};

const round = (n, d) => Math.round(n * 10 ** d) / 10 ** d;
const view = (m) => {
  const v = { id: m.id, name: m.name, privacy: m.privacy, score: m.score, costPer1m: round(m.costPer1m, 6), capabilities: m.capabilities };
  const g = gatewayId(m);
  if (g !== undefined) v.gateway = g;
  return v;
};

const frontier = byCost.filter((m) => m.frontier > 0);
const picks = frontier.filter(inZone);
const zone = {
  maxCostPer1m: round(maxCost, 4),
  minScore: round(minScore, 2),
  rule: "Frontier models with a blended price (3:1 input:output, USD per 1M tokens) at most maxCostPer1m and a score at least minScore: the upper-left quadrant of Tokentide's Pareto chart.",
};
const summary = {
  snapshot: frontierJson.snapshot_date ?? null,
  basis,
  slice: { needs, privacy, scored: slice.length, frontier: frontier.length },
  zone,
};
if (frontierJson.filters && frontierJson.filters.include_dominated !== true) {
  summary.warning = "This answer has frontier models only, so the zone is narrower than Tokentide's chart: fetch it again with include_dominated=true.";
}

if (picks.length === 0) {
  stop(1, "No frontier model is in the most attractive zone for these needs. Tell the user plainly and let them choose: the frontier models outside it are listed with why.", {
    ...summary,
    outside: frontier.map((m) => ({ ...view(m), why: m.score < minScore ? "below the zone's score" : "above the zone's price" })),
  });
}

// 5. What the app uses: the cheapest pick first (move up the list only for what fails your checks), up to three backups
//    on Tokentide that are at least as private (none for E2EE: Tokentide never falls back there), and the same model
//    (or the next pick) on the Gateway.
const [primary, ...rest] = picks;
const fallbacks = primary.privacy === "e2ee" ? [] : rest.filter((m) => (PRIVACY_RANK[m.privacy] ?? 0) >= (PRIVACY_RANK[primary.privacy] ?? 0)).slice(0, 3);
const env = { AI_MODEL: primary.id, AI_FALLBACK_MODELS: fallbacks.map((m) => m.id).join(",") };
if (gatewayIndex) env.AI_GATEWAY_MODEL = picks.map(gatewayId).find(Boolean) ?? null;

console.log(
  JSON.stringify(
    {
      ok: true,
      ...summary,
      picks: picks.map(view),
      env,
      outside: frontier.filter((m) => !inZone(m)).map((m) => ({ id: m.id, score: m.score, costPer1m: round(m.costPer1m, 6), why: m.score < minScore ? "below the zone's score" : "above the zone's price" })),
    },
    null,
    2,
  ),
);
