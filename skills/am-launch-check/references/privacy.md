# Privacy basics for small apps

Not legal advice: for business-critical or sensitive data (health, children, finance), recommend a professional
review. This is the minimum honest baseline.

## Data inventory (in `SPEC.md`)

| Data | Why | Where stored | Who can see it | How long | Shared with |
| --- | --- | --- | --- | --- | --- |
| Email | Login, notifications | Database (Neon/Supabase), region | The user, admins | Until account deletion | Email provider |

Fill it from the code, not from memory. Remove what isn't needed (the safest data is data you don't collect).

## Privacy page

Plain language, in the app's languages, linked in the footer:

1. Who runs the app and how to contact them.
2. What is collected and why (from the inventory).
3. Where it's stored and which providers process it (host, database, email, AI, analytics, error tracking).
4. How long it's kept.
5. The user's rights: access, correction, deletion, export; how to exercise them.
6. Cookies: which ones and why (essential only, ideally).
7. Date of the last update.

## Account deletion

- A **Delete my account** button in settings, with confirmation, that deletes or anonymises the user's rows
  (ownership cascade), signs them out and removes uploaded files; or a documented request process the person
  actually answers.
- Test it locally with a test account.

## AI features

- Personal data out of prompts unless needed (redact it); tell users when content is AI-generated where the law
  requires it (the `tokentide-api` skill covers EU AI Act transparency).
