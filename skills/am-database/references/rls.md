# Row-level security (Supabase)

## Find tables without RLS (read-only)

```sql
select n.nspname as schema, c.relname as table, c.relrowsecurity as rls_enabled
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where c.relkind = 'r' and n.nspname in ('public')
order by rls_enabled, c.relname;
```

And existing policies: `select schemaname, tablename, policyname, roles, cmd, qual, with_check from pg_policies;`

You run these yourself against the development database (the Supabase CLI or MCP server, or the development
connection string); production gets policies through migrations at deployment. Never run write statements against
production by hand, and never hand SQL to the person for a dashboard.

## Owner-only template

For a table with an owner column `user_id uuid references auth.users`:

```sql
alter table public.notes enable row level security;

create policy "Owners can read their notes" on public.notes
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Owners can add their notes" on public.notes
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Owners can change their notes" on public.notes
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Owners can delete their notes" on public.notes
  for delete to authenticated using ((select auth.uid()) = user_id);

create index if not exists notes_user_id_idx on public.notes (user_id);
```

Public read (e.g. published posts): a separate `for select to anon, authenticated using (published)` policy.
Server-only tables (new apps with Better Auth): `enable row level security` and **no** policies.

## Rolling out on a live app (class C change)

1. List every place the app reads/writes the table (browser code, Edge Functions, other services) and what each
   needs. Write policies that allow exactly that.
2. Write a migration with the policies but **without** `enable row level security`; apply to development.
3. Enable RLS on development; run the flow tests as two different test users and a logged-out visitor: owners
   succeed, others get nothing.
4. Ship policies to production (they do nothing until RLS is on), then enable RLS table by table at a quiet time,
   most sensitive first, with the person watching the main flow.
5. Rollback for one table: `alter table public.<t> disable row level security;` — say it before you start.
