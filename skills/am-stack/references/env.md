# Environment variables

Golden rules are in the kernel (section 3) and have no exceptions. Where each variable lives:

| Variable | Online (Vercel) | Computer (`.env.local`) |
| --- | --- | --- |
| `TOKENTIDE_API_KEY` | Production key | Low-cap development key |
| `AI_MODEL`, `AI_FALLBACK_MODELS`, `AI_GATEWAY_MODEL` | Optional overrides of the picks in `lib/ai-models.ts` (`ai-calls.md`); not secret, type **Config** | Optional, the same |
| Vercel AI Gateway | No key: deployed code signs in with the project's OIDC token | No key: `npx vercel env run -- npm run dev` brings a 12-hour token |
| `NEON_AUTH_BASE_URL` | Added by the Neon integration (Auth on): the live database's in Production, the test database's in Preview; not secret | The test database's Auth URL |
| `NEON_AUTH_COOKIE_SECRET` | Agent-generated, unseen; separate Production and Preview values | Agent-generated, unseen |
| `ALLOWED_EMAILS` | Private or invite-only apps: the emails allowed in, comma-separated (not secret, no public prefix) | The builder's email |
| `BETTER_AUTH_SECRET` | Self-managed Better Auth only: agent-generated, unseen; separate Production value | Agent-generated, unseen |
| `BETTER_AUTH_URL` | Self-managed Better Auth only: the site's address (type **Config**); Previews: see the better-auth skills | `http://localhost:3000` |
| `DATABASE_URL` | Added by the Neon or Supabase integration: the live database in Production, the test database in Preview | `npx vercel env pull .env.local`: the test database, never production |

- Provider keys: the person pastes each one once into the private window `add-key.mjs` opens; it lands in
  `.env.local` and, with `--vercel production,preview`, in Vercel as a **Secret** (`am-first-steps/references/keys.md`).
  You check names with `npx vercel env ls` and `node <am-first-steps>/scripts/check-env.mjs`, never values.
- Only if no window can open: they paste into `.env.local` in an editor; you send it on to Vercel with
  `add-key.mjs NAME --from-env-local --vercel production,preview` (no website, no second paste).
- Settings that aren't secret (a URL, a model id): `npx vercel env add NAME <environment> --value <value> --no-sensitive --yes`.
- `npx vercel env pull` replaces the whole file it writes: pull before `add-key.mjs` saves keys that live only on
  the computer, or use `npx vercel env run -- <command>`, which writes nothing.
- Random app secrets: write a fresh value into `.env.local` (for example
  `node -e "process.stdout.write('NEON_AUTH_COOKIE_SECRET='+require('crypto').randomBytes(32).toString('base64url')+'\n')" >> .env.local`)
  or pipe it into `npx vercel env add <NAME> <environment> --sensitive`, never printing it.
- A service the app needs just for its key, like Tokentide: `am-first-steps/references/keys.md`.
