# AI calls: Tokentide first, Vercel AI Gateway as fallback

Follow the `tokentide-api` skill (its reliability reference has the fallback code) and `ai-sdk` for streaming,
tools and structured output. Install both the first time a project needs AI (`skills-catalog.md`).

1. Server only (Route Handlers, Server Actions, background jobs); never client code.
2. Tokentide client with `maxRetries: 0`; fall back to the Gateway on capacity, credit, rate-limit, server and
   connection errors, honouring `Retry-After`; never on other `4xx`: fix the request. Key or account errors also
   alert a human.
3. `max_completion_tokens` on every text request; model ids in config, checked in both catalogs; the narrowest
   privacy mode.
4. Log cost, not content: never prompts or outputs. Model output is untrusted: validate and escape it; never run
   it unchecked.
5. Rate-limit every endpoint that calls a model; spending caps on both providers.
6. Test the fallback locally. Existing apps keep their AI provider; switching is only a proposal.
