-- Reserve the Founder avatar for the account that owns the whysopro username.
-- Resolve the account UUID from profiles at runtime instead of embedding a generated UUID.
create or replace function public.otavelle_protect_founder_avatar()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
declare
  founder_user_id uuid;
begin
  if new.avatar = 'founder' then
    select id
      into founder_user_id
      from public.profiles
     where lower(username) = 'whysopro'
     limit 1;

    -- Fail closed: if the Founder account cannot be resolved, nobody can claim it.
    if founder_user_id is null or auth.uid() is distinct from founder_user_id then
      raise exception 'The Founder avatar is reserved for the Otavelle founder account.'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$function$;

drop trigger if exists protect_otavelle_founder_avatar on public.profiles;

create trigger protect_otavelle_founder_avatar
before insert or update of avatar on public.profiles
for each row
execute function public.otavelle_protect_founder_avatar();
