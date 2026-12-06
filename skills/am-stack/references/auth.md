# Logins: Sign in with Google through Neon Auth

Only apps whose spec needs accounts get logins (kernel section 2). For those, the standard is **Sign in with
Google** through **Neon Auth** (Neon's managed Better Auth: Neon runs and updates it; users and sessions live in
the `neon_auth` schema of the app's own Neon database). It's free up to 60,000 monthly active users per project.

The method is your technical choice (kernel rule 13): don't offer passwords, fingerprints or other providers as an
either/or. Add email sign-in only if the person asks for it (for example, users without Google accounts).
Implementation details come from the `neon-auth` skill (`skills-catalog.md`); this file holds the decisions.

## What the person decides: who may get in

Ask once, with your recommendation (functional, so it's theirs):

- **Only me** (a private app) or **people I invite**: an allow-list of emails, `ALLOWED_EMAILS` (comma-separated,
  not secret, never with a public prefix), checked by the app on every page and in every Server Action and Route
  Handler, after the session check. Anyone else who signs in sees a friendly "This app is private" page in the
  app's language. Neon Auth has no built-in allow-list, so the app does this itself.
- **Anyone**: no list; each account sees only its own data (kernel 4.1).

Either way, build "each account has its own data" from day one, so inviting people later is a change to the list.

## Setup (when the plan reaches logins; you do it, by command)

1. **The databases come with Auth.** Both are created with `-m auth=true` (`am-database/references/neon.md` →
   Connect): an AWS region near their users (Neon Auth runs only on AWS, and not with IP Allow or Private
   Networking). Each adds its own `NEON_AUTH_BASE_URL`: the live database's in Production, the test database's in
   Development and Preview, so test accounts never mix with real ones. A database that already exists without
   Auth: you turn it on, `npx neon@latest neon-auth enable --project-id <id> --profile agentic-makers` (access to
   the Neon CLI: `am-database/references/neon.md`), read its Auth URL from `npx neon@latest neon-auth status
   --project-id <id> --profile agentic-makers` and add it: `npx vercel env add NEON_AUTH_BASE_URL <environment>
   --value <url> --yes` (`--value` is fine only because it isn't secret).
2. **Local development** uses the test database's sign-ins: `npx vercel env pull .env.local`, then `check-env.mjs`
   for `NEON_AUTH_BASE_URL`. If it's missing, get the test database's Auth URL the same way and append the line to
   `.env.local` yourself, without opening the file.
3. **`NEON_AUTH_COOKIE_SECRET`**: a random value of 32+ characters you generate without printing it, into
   `.env.local` and into Vercel (Production and Preview) with
   `npx vercel env add NEON_AUTH_COOKIE_SECRET <environment> --sensitive` (kernel section 3, rule 5).
4. **Code**, following the `neon-auth` skill's Next.js managed setup: `@neon/auth`; `lib/auth/server.ts` with
   `createNeonAuth({ baseUrl, cookies: { secret } })`; `app/api/auth/[...path]/route.ts` exporting
   `auth.handler()`; `lib/auth/client.ts` with `createAuthClient()` from `@neon/auth/next`; `proxy.ts` with
   `auth.middleware({ loginUrl })` listing only truly public pages; a sign-in page with one **Continue with
   Google** button calling `authClient.signIn.social({ provider: "google", callbackURL })`. Never call
   `betterAuth()`, add a database adapter or run Better Auth migrations: Neon hosts the auth server.
5. **Every Server Action and Route Handler** checks `auth.getSession()` (no user: 401), then the allow-list, then
   ownership, before touching data (kernel 4.1), whatever the proxy already did. Use `security-and-hardening`.
6. **Trusted domains**: `localhost` works out of the box. Before trying sign-in on the live address, you add it
   to the live database's Auth: `npx neon@latest neon-auth domain add https://<project>.vercel.app --project-id
   <live id> --profile agentic-makers` (and any custom domain), with `https://` and no trailing slash; check with
   `npx neon@latest neon-auth domain list` (same flags). Never `https://*.vercel.app`, and never a console step for the person.
   Preview links say "invalid domain" unless added: expected; test sign-in locally and on the live address.

## Google sign-in: Neon's shared one (the default, also with real users)

Google sign-in works at once with Neon's shared Google credentials, on by default: nobody touches Google Cloud,
before or after launch. Google's screen shows Neon's name instead of the app's. Say it once, plainly: "Google's
sign-in screen will mention Neon, the service that runs your app's sign-in. That's normal, and there's nothing to
set up." Don't recommend switching, and don't bring it up again at launch.

## Only on request: the app's own Google sign-in

Two reasons, and only these: the person asks for their app's name on Google's screen, or Google sign-in stops
working with an error about the sign-in client (Neon describes its shared credentials as meant for development, so
it may change them one day; no data is lost). Then do the 10-minute step together.

The 10-minute step. Google offers no command for creating a sign-in client, so this is one of the few things the
person clicks; make it easy: open each page for them yourself, one at a time, with one line saying what to fill
(they need a Google account):

1. https://console.cloud.google.com/projectcreate → a project named after the app → **Create**.
2. https://console.cloud.google.com/auth/branding → app name, support email; audience **External**; contact email.
   Skip the logo: it starts a longer Google review.
3. https://console.cloud.google.com/auth/clients/create → **Web application** → **Authorized redirect URIs**: the
   live database's `NEON_AUTH_BASE_URL` followed by `/callback/google` (you give them the exact address; it isn't
   secret, and Neon's dialog shows it too).
4. The **Client ID** and **Client secret** go into Neon only: open the live database's console for them
   (`npx vercel integration open neon <project>-db`) → **Auth** → **OAuth providers** → Google → their own
   credentials. The secret is pasted only there, never in chat.
5. https://console.cloud.google.com/auth/audience → **Publish app**, so every Google account can sign in (in
   "Testing", only listed test users can). Basic sign-in (name and email) normally needs no Google review.
6. You try it on the live address, then switch off localhost sign-ins on the live database yourself:
   `npx neon@latest neon-auth domain allow-localhost disable --project-id <live id> --profile agentic-makers`.

Even then, the test database keeps the shared sign-in. If the app uses email sign-in in production, Neon also needs a
custom email sender (its shared one is for development).

## Other cases

- Existing apps keep their login system (`am-adopt`); a move is only a proposal.
- A feature Neon Auth doesn't offer (passkeys, two-factor, SSO), or a new app on Supabase: self-managed Better
  Auth (`better-auth-*` skills, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`). Its Google sign-in needs the app's own
  Google credentials from the start (the step above, with Better Auth's callback address); say so plainly as the
  cost of that choice.
