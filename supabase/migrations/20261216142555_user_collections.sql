create table if not exists public.user_collections (
  user_id uuid primary key references auth.users(id) on delete cascade,
  progress jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint user_collections_progress_is_object check (jsonb_typeof(progress) = 'object')
);

alter table public.user_collections enable row level security;

revoke all on table public.user_collections from anon;
grant select, insert, update on table public.user_collections to authenticated;

drop policy if exists "Users can read their own collection" on public.user_collections;
create policy "Users can read their own collection"
  on public.user_collections for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own collection" on public.user_collections;
create policy "Users can insert their own collection"
  on public.user_collections for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own collection" on public.user_collections;
create policy "Users can update their own collection"
  on public.user_collections for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
