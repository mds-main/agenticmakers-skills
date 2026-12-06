# Health check report

Read-only. Use the inventory script output, the secret scan, and reading the code. Write
`tasks/health-check.md` in the person's language with this shape, then present it in chat in five lines or
fewer, offering to go through any part.

```markdown
# Health check — <app name> — <date>

## In one sentence
<What the app is and how healthy it is, kindly and honestly.>

## Urgent (fix first)
- <finding> — <what it means for you, one plain sentence> — <what I recommend>

## Traffic lights
| Area | Light | Why |
| --- | --- | --- |
| Way back (Git, GitHub, backups) | 🟢/🟡/🔴 | |
| Secrets (keys, passwords) | | |
| Logins and permissions | | |
| Your data (database, backups, who can read it) | | |
| Errors and logs | | |
| Tests and automatic checks | | |
| Packages (outdated or vulnerable) | | |

## Already good
- <genuine strengths>

## Top 5 improvements (proposed order)
1. …

## Intake
<answers from intake.md>

## Stack
<framework, language, host, database, login system, AI providers, package manager>
```

## What to look for

**Secrets (🔴 if any)**
- Secret values committed to Git now or in history (`secret-scan.mjs --all`, plus `--history` if Git exists).
- Secret keys sent to the browser: variables with `NEXT_PUBLIC_`, `VITE_`, `PUBLIC_`, `EXPO_PUBLIC_`,
  `REACT_APP_` prefixes holding a *secret* (service-role/secret keys, API keys of paid providers, database URLs).
  Supabase *publishable/anon* keys and Firebase web config are public by design — not a finding by themselves.
- Keys pasted in code, comments, logs or URLs.

**Logins and permissions (🔴 if any)**
- Server endpoints (API routes, Server Actions, Edge/Cloud Functions) that read or change data without checking
  who is calling.
- Endpoints that check *that* someone is logged in but not *which* data they may touch (IDOR: `/api/orders/123`
  returns anyone's order).
- Admin pages protected only by hiding the link.
- Supabase tables without row-level security, or with policies like `using (true)` on private data.
- Firebase rules `allow read, write: if true`.

**Your data**
- Where it lives, whether backups exist (free Supabase plans have none; Neon keeps history for a limited window),
  whether development uses the production database.

**Errors and logs**
- Users seeing stack traces; no error pages; logs printing personal data, tokens or prompts.

**Tests and checks**
- Do build, lint, type check and tests exist and pass? Is there CI? (Recorded later by `baseline.mjs`.)

**Packages**
- `npm audit --omit=dev` (or the package manager's equivalent) only after reading scripts (rule 1). Report
  high/critical issues in production dependencies; do not upgrade anything now.

## Tone

- Lead with what works. Many first apps are impressive; say so when true.
- One plain sentence per finding about the consequence ("anyone who knows the address can read every order").
- No blame, no "this is terrible", no jargon without a one-line explanation.
- Urgent findings: calm and clear, with the recommended next step and that you will do it together, safely.
