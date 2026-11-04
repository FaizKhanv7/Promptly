-- Persistent usernames.
--
-- profiles.username is the account's public handle: 3-20 letters, digits or
-- underscores, unique regardless of capitalisation. It is NULL until the user
-- picks one (every existing account starts that way and is prompted on its
-- next sign-in). Email addresses live only in auth.users and are never copied
-- here.
--
-- Clients cannot write profiles.username directly. They call claim_username(),
-- which runs as the table owner, takes the account from auth.uid() (never from
-- an argument) and can only fill a username that is still NULL. profiles.
-- display_name (what leaderboards and teacher views already read) is kept equal
-- to the username so there is one name everywhere.

alter table public.profiles add column if not exists username text;

alter table public.profiles drop constraint if exists profiles_username_format;
alter table public.profiles add constraint profiles_username_format
  check (username is null or username ~ '^[A-Za-z0-9_]{3,20}$');

-- The real uniqueness guarantee: case-insensitive, enforced by the database.
create unique index if not exists profiles_username_lower_key
  on public.profiles (lower(username));

-- ---------------------------------------------------------------------------
-- Clients may not set, change or clear a username, and may not rename
-- display_name once a username exists. (postgres / service_role and the
-- SECURITY DEFINER functions below run as privileged roles and are exempt.)
-- Extends the privilege guard from 202610210001 without replacing it.
-- ---------------------------------------------------------------------------
create or replace function public.guard_profile_username()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user in ('postgres', 'supabase_admin', 'service_role') then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.username is not null then
      raise exception 'Usernames can only be chosen through claim_username().' using errcode = '42501';
    end if;
  else
    if new.username is distinct from old.username then
      raise exception 'Usernames can only be chosen through claim_username().' using errcode = '42501';
    end if;
    if old.username is not null and new.display_name is distinct from old.display_name then
      raise exception 'Your display name follows your username.' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_guard_username on public.profiles;
create trigger profiles_guard_username
before insert or update on public.profiles
for each row execute function public.guard_profile_username();

-- ---------------------------------------------------------------------------
-- claim_username: set the caller's username once.
--   * creates the profile row for a brand-new account, or fills the NULL
--     username of an existing one
--   * 22023 invalid_username, 23505 already taken (unique index), P0001
--     username_already_set
-- ---------------------------------------------------------------------------
create or replace function public.claim_username(p_username text, p_teacher_requested boolean default false)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  clean text := btrim(coalesce(p_username, ''));
begin
  if uid is null then
    raise exception 'You must be signed in.' using errcode = '42501';
  end if;
  if clean !~ '^[A-Za-z0-9_]{3,20}$' then
    raise exception 'invalid_username' using errcode = '22023';
  end if;

  insert into public.profiles (id, display_name, username, teacher_requested)
  values (uid, clean, clean, coalesce(p_teacher_requested, false))
  on conflict (id) do update
    set username = excluded.username,
        display_name = excluded.display_name
    where public.profiles.username is null;

  if not found then
    raise exception 'username_already_set' using errcode = 'P0001';
  end if;
  return clean;
end;
$$;

-- ---------------------------------------------------------------------------
-- username_available: a yes/no for the live check in the setup screen. Returns
-- nothing else about other accounts. The unique index remains the authority.
-- ---------------------------------------------------------------------------
create or replace function public.username_available(p_username text)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  clean text := btrim(coalesce(p_username, ''));
begin
  if uid is null then
    raise exception 'You must be signed in.' using errcode = '42501';
  end if;
  if clean !~ '^[A-Za-z0-9_]{3,20}$' then
    return false;
  end if;
  return not exists (
    select 1 from public.profiles
    where id <> uid and (lower(username) = lower(clean) or display_name = clean)
  );
end;
$$;

revoke execute on function public.guard_profile_username() from public, anon, authenticated;
revoke execute on function public.claim_username(text, boolean) from public, anon;
revoke execute on function public.username_available(text) from public, anon;
grant execute on function public.claim_username(text, boolean) to authenticated;
grant execute on function public.username_available(text) to authenticated;
