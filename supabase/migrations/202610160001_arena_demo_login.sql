-- Temporary classroom-login support for the live Arena when Supabase Auth is
-- not enabled. Tokens are opaque, hashed before storage, and expire after 8h.
create table if not exists public.arena_demo_sessions (
  token_hash text primary key,
  username text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
alter table public.arena_demo_sessions enable row level security;

create table if not exists public.arena_login_attempts (
  actor_key text primary key,
  window_started_at timestamptz not null default now(),
  failed_count integer not null default 0 check (failed_count >= 0),
  locked_until timestamptz
);
alter table public.arena_login_attempts enable row level security;

-- Five bad sign-ins from an address lock that address for 15 minutes.
create or replace function public.record_arena_login_attempt(p_actor text, p_success boolean)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare attempt public.arena_login_attempts%rowtype;
begin
  insert into public.arena_login_attempts (actor_key) values (p_actor) on conflict (actor_key) do nothing;
  select * into attempt from public.arena_login_attempts where actor_key = p_actor for update;
  if attempt.locked_until is not null and attempt.locked_until > now() then return false; end if;
  if p_success then
    update public.arena_login_attempts set window_started_at = now(), failed_count = 0, locked_until = null where actor_key = p_actor;
    return true;
  end if;
  if attempt.window_started_at < now() - interval '15 minutes' then
    update public.arena_login_attempts set window_started_at = now(), failed_count = 1, locked_until = null where actor_key = p_actor;
    return true;
  end if;
  if attempt.failed_count + 1 >= 5 then
    update public.arena_login_attempts set failed_count = failed_count + 1, locked_until = now() + interval '15 minutes' where actor_key = p_actor;
    return false;
  end if;
  update public.arena_login_attempts set failed_count = failed_count + 1 where actor_key = p_actor;
  return true;
end;
$$;
revoke all on function public.record_arena_login_attempt(text, boolean) from public;
grant execute on function public.record_arena_login_attempt(text, boolean) to service_role;

-- Demo access does not create a Supabase Auth user, so preserve the actor in
-- a separate column while retaining user_id for real Supabase-auth accounts.
alter table public.arena_attempts alter column user_id drop not null;
alter table public.arena_attempts add column if not exists demo_username text;
alter table public.arena_attempts add constraint arena_attempts_actor_check check (user_id is not null or demo_username is not null);

create table if not exists public.arena_level_failures (
  actor_key text not null,
  level_id text not null,
  failure_count integer not null default 0 check (failure_count >= 0),
  locked_until timestamptz,
  primary key (actor_key, level_id)
);
alter table public.arena_level_failures enable row level security;

-- Three unsuccessful flags pause just that level for 15 minutes. A successful
-- flag clears its counter, so this discourages guessing without punishing a
-- learner who eventually demonstrates the concept.
create or replace function public.can_arena_level_attempt(p_actor text, p_level text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select coalesce((select locked_until is null or locked_until <= now() from public.arena_level_failures where actor_key = p_actor and level_id = p_level), true);
$$;
create or replace function public.record_arena_level_attempt(p_actor text, p_level text, p_found boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare current_failures integer;
begin
  if p_found then delete from public.arena_level_failures where actor_key = p_actor and level_id = p_level; return; end if;
  insert into public.arena_level_failures (actor_key, level_id, failure_count) values (p_actor, p_level, 1)
  on conflict (actor_key, level_id) do update set failure_count = public.arena_level_failures.failure_count + 1;
  select failure_count into current_failures from public.arena_level_failures where actor_key = p_actor and level_id = p_level;
  if current_failures >= 3 then update public.arena_level_failures set locked_until = now() + interval '15 minutes' where actor_key = p_actor and level_id = p_level; end if;
end;
$$;
revoke all on function public.can_arena_level_attempt(text, text) from public;
revoke all on function public.record_arena_level_attempt(text, text, boolean) from public;
grant execute on function public.can_arena_level_attempt(text, text) to service_role;
grant execute on function public.record_arena_level_attempt(text, text, boolean) to service_role;
