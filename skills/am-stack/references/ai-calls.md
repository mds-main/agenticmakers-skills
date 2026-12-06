# AI calls: Pareto-frontier models, Tokentide first, Vercel AI Gateway as fallback

Follow the `tokentide-api` skill (its reliability reference has the fallback code) and `ai-sdk` for streaming,
tools and structured output. Install both the first time a project needs AI (`skills-catalog.md`).

## Which models: the upper-left corner of Tokentide's Pareto frontier

Only text models on Tokentide's daily Pareto frontier inside its most attractive zone (the upper-left corner of
its chart: the most intelligence per dollar), unless the person explicitly asks for a specific model. Never from
memory, another project or an example in the docs: models change every week. Pick when you add or change an AI
feature, when an app you take over calls models, when the person asks, and at the monthly update check.

1. **Today's frontier, with every scored model** (the zone is drawn from all of them), using the project's key
   without printing it:

   ```bash
   T=$(node -p "require('os').tmpdir()")
   node --env-file=.env.local -e "fetch('https://api.tokentide.app/v1/models/pareto?include_dominated=true',{headers:{authorization:'Bearer '+process.env.TOKENTIDE_API_KEY}}).then(r=>r.text()).then(t=>process.stdout.write(t))" > "$T/pareto.json"
   curl -s https://ai-gateway.vercel.sh/v1/models > "$T/gateway.json"
   ```

   The Tokentide connector's `get_pareto_models` (with `include_dominated`) also works when its answer arrives
   whole; saved to a file, the script reads it and refuses one that was cut off.
2. **Pick**: `node <am-stack>/scripts/pick-models.mjs "$T/pareto.json" --gateway "$T/gateway.json"`, adding
   `--needs` for what the feature uses (`json_schema` for structured output, `tools`, `vision` for images,
   `reasoning`) and `--privacy private` when prompts carry personal or confidential data (that key then gets
   privacy mode `private` too). It prints the picks, cheapest first, the zone and the values below. Exit 1:
   nothing in the zone fits; tell the person in one plain sentence and let them choose. E2EE models are left out
   (they need client-side encryption) unless the person asks for them.
3. **Start with the cheapest pick**: try it on 3–5 real examples of the task and move up the list only for what
   fails them.
4. **One place for model ids**: `lib/ai-models.ts` holds the picks and the snapshot date, each overridable by an
   environment variable (not secret, type **Config**): `AI_MODEL`; `AI_FALLBACK_MODELS`, sent as
   `X-Tokentide-Fallback-Models` (up to 3 backups on Tokentide, never less private); `AI_GATEWAY_MODEL`, the same
   model or the next pick on the Gateway. No model id anywhere else in the code.
5. **A model the person names wins** (kernel rule 13): if it's outside the zone, say once what it costs compared
   with the picks, then use it. Images, speech, embeddings and other non-text models: `tokentide-api`.
6. **Monthly**: run steps 1–2 again; if a cheaper pick passes the same examples, update `lib/ai-models.ts`, push,
   and tell the person in one line what changed and what it saves.

## Rules for every call

1. Server only (Route Handlers, Server Actions, background jobs); never client code.
2. Tokentide client with `maxRetries: 0` and the fallback header; fall back to the Gateway on capacity, credit,
   rate-limit, server and connection errors, honouring `Retry-After`; never on other `4xx`: fix the request. Key or
   account errors also alert a human.
3. The Gateway needs no key on Vercel: deployed code signs in with the project's OIDC token (the AI SDK does it by
   itself; with the OpenAI SDK pass `apiKey: await getVercelOidcToken()` from `@vercel/oidc` on every request).
   On the computer, `npx vercel env run -- npm run dev` brings a 12-hour token without writing any file.
4. `max_completion_tokens` on every text request; the narrowest privacy mode the picks allow.
5. Log cost, not content: never prompts or outputs. Model output is untrusted: validate and escape it; never run
   it unchecked.
6. Rate-limit every endpoint that calls a model; spending caps on both providers.
7. Test the fallback locally. Existing apps keep their AI provider (switching is only a proposal); on Tokentide,
   their models follow this file.
