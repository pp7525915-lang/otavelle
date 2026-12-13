-- Tighten the authenticated role to the minimum privileges required by
-- Otavelle's account profile UI. RLS continues to limit rows to auth.uid().

begin;

-- Browser users only need to read their own profile and update the
-- explicitly granted profile fields. They do not need table-level
-- REFERENCES, TRIGGER, or TRUNCATE privileges.
revoke references, trigger, truncate
  on table public.profiles
  from authenticated;

-- Usernames are assigned during account creation and must not be editable
-- through the browser profile update endpoint.
revoke update (username)
  on table public.profiles
  from authenticated;

commit;
