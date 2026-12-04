-- Applied to project etstlrbcsodcvsfshafr (Cayo-Budgets) on 2026-12-04
create table public.budgets (
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  year       int  not null check (year between 2000 and 2100),
  data       jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, year),
  constraint budgets_data_size check (pg_column_size(data) < 5000000)
);
comment on table public.budgets is 'One budget per signed-in user per year (Cayo Budgets app).';
alter table public.budgets enable row level security;
create policy "read own budget"   on public.budgets for select to authenticated using ((select auth.uid()) = user_id);
create policy "add own budget"    on public.budgets for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "update own budget" on public.budgets for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "delete own budget" on public.budgets for delete to authenticated using ((select auth.uid()) = user_id);
revoke all on public.budgets from anon;
grant select, insert, update, delete on public.budgets to authenticated;
create or replace function public.budgets_touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end; $$;
create trigger budgets_touch_updated_at before update on public.budgets
for each row execute function public.budgets_touch_updated_at();
