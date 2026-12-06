# Keys: one window, one paste (the person pastes, you do the rest)

Golden rules in the guide (kernel section 3) apply without exception: never ask for a key in chat, never print or read
`.env` files, check names only (`check-env.mjs`, `npx vercel env ls`).

## A service the app needs, just for its key

When the spec needs an outside service (films, maps, weather, email, AI…), the account is the person's (their email,
their verification), and everything else is yours. Make their part as short as it can be:

1. **Pick the service** yourself (kernel rule 13): official, a free plan that covers the spec, the shortest sign-up.
   Before they sign up, say in two lines what it gives the app, what's free and what would cost money: "Free up to
   1,000 searches a day, plenty for you; more would cost about 1 USD a month, and I'd tell you well before." Write
   it in `SPEC.md` → **Services and costs**.
2. **Open the sign-up page for them** (`open "<url>"` on a Mac, `start "" "<url>"` on Windows, or your browser
   pane), already on the right form when the site allows it.
3. **List only what they must do**, five steps at most, with the exact text for anything that isn't personal
   (the app's name, "What will you use it for?"). Their email and name are theirs to type: never put personal
   details in a URL, and don't fill them in yourself. Say what arrives (often an email with the key and a link to
   activate it), how long it takes, and to check spam after 10 minutes.
4. **The key never touches the chat.** When they have it: "A small private window is about to open: paste the key
   there and click OK. It goes straight into your app's private settings; I never see it." Then run `add-key.mjs`
   (below). Ask them to keep the email or save the key in their password manager.
5. **Check and test it yourself**: names only (`check-env.mjs`, `npx vercel env ls`), then one real call through
   the app or a tiny server-side script that prints only "works" or the error, never the key or a URL holding it.

## The key window: `add-key.mjs`

From the project root, with a 10-minute timeout (the window waits for them):

`node <am-first-steps folder>/scripts/add-key.mjs NAME --vercel production,preview --prompt "<one line in their language>"`

- It opens the computer's own window with the typing hidden (macOS dialog, Windows box, Linux zenity or kdialog);
  they paste and click **OK**.
- It writes `NAME=…` in `.env.local` (refusing if `.env.local` isn't git-ignored), adds `NAME=` to `.env.example`,
  and with `--vercel` stores it in Vercel as a **Secret** for Production and Preview, handing the value to Vercel's
  own CLI on stdin. It prints the name and the length, never the value.
- `--starts-with tt_live_` (or the provider's prefix) catches a wrong paste before anything is saved.
- Exit 1 (closed or empty): ask whether to try again. 4 (doesn't look like a key): they copy it again. 3 (no window
  here, e.g. a Linux machine without a desktop): the editor way below. 5 (saved locally, Vercel refused): fix the
  Vercel link or login and run it again.
- Separate keys per environment (kernel golden rule 7) when the provider allows several: first the live key with
  `--vercel production,preview`, then the low-limit development key without `--vercel` (it replaces only the
  `.env.local` line).
- Vercel uses a new key from the next deployment: push, or `npx vercel redeploy <latest production URL>`. That's
  yours too.

## Random app secrets (never through the person)

Values you generate yourself (like `BETTER_AUTH_SECRET`, `NEON_AUTH_COOKIE_SECRET`):
`openssl rand -base64 32 | npx vercel env add BETTER_AUTH_SECRET production --sensitive` (and again for `preview`,
with a different value), and a fresh value written straight into `.env.local`. Never echo them.

## Last resort: the editor

Only when the window can't open (exit 3):

1. You create `.env.local` with the names and empty values (`NAME=`), open it in their editor (`os-paths.md` →
   "Opening a file"); they paste each value after the `=` (no spaces, no quotes), save (Cmd/Ctrl + S) and say
   "done". You run `check-env.mjs`.
2. Vercel is yours: `node <am-first-steps folder>/scripts/add-key.mjs NAME --from-env-local --vercel production,preview`
   sends the saved value on as a **Secret** without showing it (no window, no website). You redeploy.

## Provider notes

**Tokentide (main AI, only when the app needs AI)**: sign-up https://tokentide.app/sign-up (confirm the email; a
passkey is recommended). Key page https://tokentide.app/app/keys: it starts with `tt_live_` and is shown once
(`--starts-with tt_live_`). Privacy mode `private` when prompts carry personal or confidential data; otherwise `all`,
so the model picks (`am-stack/references/ai-calls.md`) can include Claude, GPT or Gemini. Prepaid credit from 10 USD that never expires (https://tokentide.app/app/billing), with a daily cap and
alerts: no surprise bill. A second, low-cap key for development. The `tokentide-api` skill has the integration rules.

**Vercel AI Gateway (backup AI)**: no key and nothing to set up: deployed code signs in with the project's own
OIDC token. Free monthly credits cover some models; for others the person buys credits (money: their decision).

**Neon CLI (database settings Vercel's CLI can't reach: Auth domains, sign-in providers, branches)**: one API key,
pasted once into the window and kept as a Neon CLI profile (`am-database/references/neon.md` → "The Neon CLI").

**Databases**: `am-database` (connected by command; the keys arrive through Vercel, never through the person).

**Sentry (error alerts, before real users)**: `npx @sentry/agent-plugin install` and
`am-stack/references/errors-and-logs.md`; the person signs up on https://sentry.io (free Developer plan).

## If a key leaks

Calmly: the person revokes it on the provider's site now and creates a new one; you run `add-key.mjs` again,
redeploy and verify. Never rewrite Git history to hide it; the revoked key is worthless.
