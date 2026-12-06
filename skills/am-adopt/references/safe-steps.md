# Safe steps

## Change classes

| Class | Examples | Behaviour | How |
| --- | --- | --- | --- |
| A — invisible | tests, CI, `.gitignore`, docs, `SPEC.md`, comments, types-only changes, extracting a function with identical behaviour | none | normal step |
| B — protective | error boundaries, friendly error pages, structured logs, input validation that only rejects what was already broken, security headers in report-only mode | none for legitimate use | normal step + proof legitimate use is unchanged |
| C — visible | auth checks on an open endpoint, row-level security, enforcing CSP, rate limits, renaming anything external, dependency major upgrades, data migrations, UI changes | yes | `risky-fixes.md`: named, approved, alone, observe-first where possible |

Never put two classes in one commit.

## Sizing

- Aim for under ~200 changed lines of hand-written code per step. Pure moves/renames of *internal* code are
  done by a tool and reviewed as "no logic changed".
- One concern per step: "add error boundary to /dashboard" — not "improve dashboard".
- Dependency updates: one package (or one tightly coupled group) per step, smallest version that fixes the
  issue, changelog read for breaking changes, baseline compared.

## Typical first steps (in order, each its own commit)

1. `SPEC.md`, `tasks/`, health-check report (A).
2. Test tool + flow tests (A).
3. CI running the baseline commands on every push (A) — see `am-launch-check/references/ci.md`.
4. Secret protections and environment separation (A, but environment changes on the host are done by the person).
5. Urgent security fixes (C), each alone.
6. Error handling and logs (B).
7. Refactors that unblock what the person wants next (A).

## Commit message

```text
<what changes, in one plain line>

Does not change: <flows/contracts explicitly unaffected>
Class: A invisible / B protective / C visible (approved by <person> on <date>)
Checked: baseline compare pass; tests <added/updated>; tried locally by <whom>
Undo: git revert <this commit>, or roll back the deployment on <host>
```

## Live apps

- One release at a time; never push the next step until the previous one has been live and fine for a while
  (at least one real use of the affected flow, or a day for busy apps).
- Push at a quiet time the person chooses.
- After the deploy, run read-only smoke checks and ask the person to try the main flow.
- If anything looks wrong: roll back first (host's instant rollback or revert), investigate second.
