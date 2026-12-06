# Skills installed only when a project needs them

The setup procedure (https://agenticmakers.app/install.md) installs the core skills for everyone. These load
their descriptions into every session once installed, so they wait until a project needs them. Install the line
for the need (your call: say in one plain sentence that you're adding expert instructions), replacing `<agent>` with your tool (`claude-code`, `codex`, `cursor`,
`github-copilot`, `opencode`, `antigravity`), then read the new `SKILL.md`.

| Need | Skills | Install line |
| --- | --- | --- |
| AI features | `tokentide-api`, `ai-sdk` | `npx skills add mds-main/tokentide-plugins --skill tokentide-api -g -a <agent> --copy -y` and `npx skills add vercel/ai --skill ai-sdk -g -a <agent> --copy -y` |
| Logins (Sign in with Google through Neon Auth, the default) | `neon-auth` | `npx skills add neondatabase/agent-skills --skill neon-auth -g -a <agent> --copy -y` |
| Logins with self-managed Better Auth (a feature Neon Auth lacks, or no Neon) | `better-auth-best-practices`, `better-auth-security-best-practices` | `npx skills add better-auth/skills --skill better-auth-best-practices --skill better-auth-security-best-practices -g -a <agent> --copy -y` |
| Database on Neon | `neon-postgres` | `npx skills add neondatabase/agent-skills --skill neon-postgres -g -a <agent> --copy -y` |
| Database on Supabase | `supabase`, `supabase-postgres-best-practices` | `npx skills add supabase/agent-skills --skill supabase --skill supabase-postgres-best-practices -g -a <agent> --copy -y` |
| Phone app (PWA) | `pwa-development` | `npx skills add alinaqi/maggy --skill pwa-development -g -a <agent> --copy -y` |
| Logs and error alerts | `observability-and-instrumentation` | `npx skills add addyosmani/agent-skills --skill observability-and-instrumentation -g -a <agent> --copy -y` |
| Bigger React apps | `vercel-react-best-practices`, `vercel-composition-patterns` | `npx skills add vercel-labs/agent-skills --skill vercel-react-best-practices --skill vercel-composition-patterns -g -a <agent> --copy -y` |

Not on this list? Look on https://skills.sh, prefer widely used, maintained skills whose scripts you can read,
explain the choice in one plain sentence and install it. Never install `leonxlnx/taste-skill` (failed a
security audit) or `pbakaus/impeccable` as-is (downloads a binary and has a mode that runs agents without
permission prompts).
