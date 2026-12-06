# Automatic checks on every push

Explain: "From now on GitHub re-checks every change I push — the same checks I run before pushing, but
automatically, so nothing slips through."

## Workflow (Next.js / npm; adapt the package manager and script names to the project)

Create `.github/workflows/checks.yml`:

```yaml
name: Checks
on:
  push:
    branches: [main]
permissions:
  contents: read
jobs:
  checks:
    runs-on: ubuntu-latest
    timeout-minutes: 20
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run lint --if-present
      - run: npx tsc --noEmit
        if: hashFiles('tsconfig.json') != ''
      - run: npm test --if-present
      - run: npm run build
        env:
          # Builds that need variables get harmless placeholders here, never real secrets.
          SKIP_ENV_VALIDATION: "1"
      - name: Secret scan
        run: node scripts/secret-scan.mjs --all
      - name: Dependency audit (production, high and critical)
        run: npm audit --omit=dev --audit-level=high
```

Copy `am-first-steps/scripts/secret-scan.mjs` into the project's `scripts/` folder so CI can run it (commit it;
it contains no secrets).

For adopted apps, use only the checks that exist in `tasks/baseline.json` and pass today; add the rest as they get
fixed (ratchet). If the build needs real secrets to succeed, don't add them to GitHub: make the build tolerate
missing values, or skip the build step in CI and rely on Vercel's build for now (note it in `tasks/todo.md`).

## Watch every run

A red run makes GitHub email the person; they should never be the one who finds it. After every push, watch the
run to the end (`gh run watch`). Red: read `gh run view <id> --log-failed`, reproduce it locally, fix it, run the
checks and push again. Don't add rules that require pull requests: work happens on `main`.
