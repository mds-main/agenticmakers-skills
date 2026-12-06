# Spec of today (reverse spec)

`SPEC.md` describes the app **as it behaves now**. It is the contract every later change is checked against.
Write it in the person's language; code names stay as they are.

```markdown
# <App name> — what it does today

## In plain words
- **What it is:** …
- **Who uses it:** …
- **Main things people do with it:** (the 3–7 main flows, e.g. "sign up", "book a slot", "pay")
- **What it does not do:** …
- **How we know it works:** (the checks in tasks/baseline.json and the flow tests)

## Status
Adopted with the Agentic Makers method on <date>. Starting point: tag `am-start-<date>`.

## Flows (one block per main flow)
### <Flow name>
- Who: (visitor / signed-in user / admin)
- Steps: …
- Data read/written: …
- Notes and oddities: (behaviour that looks unusual but is what users experience today — kept unless the
  person decides otherwise)
- Test: <file> (or "to add")

## External contracts (frozen — changing one is a behaviour change)
| Kind | Name | Used by |
| --- | --- | --- |
| URL/route | /pricing, /api/checkout | visitors, search engines, Stripe |
| Webhook endpoint | /api/stripe/webhook | Stripe |
| Login callback | /auth/callback | Google OAuth, Supabase Auth |
| Cookie | sb-access-token | browsers of signed-in users |
| Environment variable | STRIPE_SECRET_KEY | host settings |
| Database table/column | profiles.plan | app, Supabase API, reports |
| Email | "Welcome" from hello@… | new users |
| Scheduled job | daily 03:00 cleanup | host cron |

## Technical sections
Stack, hosting, environments (names only), data model, integrations, known issues (link to
tasks/health-check.md), decisions (including any time the person chose a different route — kernel rule 13).
```

## How to build it

1. Start from routes/pages and server endpoints (the inventory lists them), then follow each main flow through
   the code.
2. Mark every inference "to confirm" and ask the person, one question at a time, offering your best guess.
   Non-technical owners know the flows from the outside; that is what you need.
3. When the code does something the person did not know (an extra email, a hidden page, a field nobody uses),
   record it and ask; never remove it on your own.
4. Keep it short: a spec nobody reads protects nothing. Aim for one or two screens before the technical part.
