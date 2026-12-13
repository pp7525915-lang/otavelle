-- Otavelle account foundation.
-- Run this in the Supabase SQL Editor before enabling account registration.
-- The email column is private and is never exposed by the browser-facing RLS policies.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  email text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_format check (username ~ '^[a-z0-9_]{3,20}$')
);

create unique index if not exists profiles_username_lower_unique
  on public.profiles (lower(username));

alter table public.profiles enable row level security;

drop policy if exists "Users can read their own profile" on public.profiles;
create policy "Users can read their own profile"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create or replace function public.otavelle_create_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  chosen_username text;
begin
  chosen_username := lower(coalesce(new.raw_user_meta_data ->> 'username', ''));
  if chosen_username !~ '^[a-z0-9_]{3,20}$' then
    raise exception 'A valid Otavelle username is required';
  end if;

  insert into public.profiles (id, username, email)
  values (new.id, chosen_username, new.email);

  return new;
end;
$$;

drop trigger if exists otavelle_auth_user_created on auth.users;
create trigger otavelle_auth_user_created
  after insert on auth.users
  for each row execute procedure public.otavelle_create_profile();

create or replace function public.otavelle_sync_profile_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is distinct from old.email then
    update public.profiles
      set email = new.email, updated_at = now()
      where id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists otavelle_auth_email_updated on auth.users;
create trigger otavelle_auth_email_updated
  after update of email on auth.users
  for each row execute procedure public.otavelle_sync_profile_email();

revoke all on public.profiles from anon;
grant select on public.profiles to authenticated;
-- Users may change their username, but only Auth may change the private email column.
grant update (username) on public.profiles to authenticated;

-- Trigger functions are called by their owning triggers, not directly through the public API.
revoke execute on function public.otavelle_create_profile() from public, anon, authenticated;
revoke execute on function public.otavelle_sync_profile_email() from public, anon, authenticated;


-- Phase 1: account-wide profile fields. Collection progress remains local.
alter table public.profiles
  add column if not exists display_name text,
  add column if not exists bio text,
  add column if not exists avatar text,
  add column if not exists favorite_anime_id text,
  add column if not exists equipped_titles jsonb;

grant update (display_name, bio, avatar, favorite_anime_id, equipped_titles)
  on public.profiles to authenticated;
