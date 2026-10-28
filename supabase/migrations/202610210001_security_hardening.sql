-- Security hardening (findings in security/REPORT-baseline.md).
-- Does not edit earlier migrations; every change here is additive or a replace.
--
-- Verifying a teacher (manual, run as postgres / in the SQL editor):
--   update public.profiles
--      set role = 'teacher', teacher_verified = true, teacher_requested = false
--    where id = '<auth user uuid>';

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------------
-- 1. Teacher privilege: role / teacher_verified are not client-writable.
-- ---------------------------------------------------------------------------
alter table public.profiles add column if not exists teacher_verified boolean not null default false;
-- Pending-request flag the UI may set; it grants nothing by itself.
alter table public.profiles add column if not exists teacher_requested boolean not null default false;

create or replace function public.guard_profile_privileges()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  -- SECURITY INVOKER on purpose: current_user is the real caller role.
  if current_user in ('postgres', 'supabase_admin', 'service_role') then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.role is distinct from 'student' or new.teacher_verified then
      raise exception 'Teacher access must be granted by an administrator.' using errcode = '42501';
    end if;
  elsif new.role is distinct from old.role or new.teacher_verified is distinct from old.teacher_verified then
    raise exception 'Role and teacher verification can only be changed by an administrator.' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_guard_privileges on public.profiles;
create trigger profiles_guard_privileges
before insert or update on public.profiles
for each row execute function public.guard_profile_privileges();

-- Existing role = 'teacher' rows stay role = 'teacher' but are NOT verified,
-- so they lose teacher powers until an administrator verifies them.
create or replace function public.is_current_user_teacher()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role = 'teacher' and teacher_verified from public.profiles where id = auth.uid()), false);
$$;

-- ---------------------------------------------------------------------------
-- 2. classroom_members: no client inserts at all (join_classroom only).
-- ---------------------------------------------------------------------------
drop policy if exists "teachers manage their classroom members" on public.classroom_members;
create policy "teachers read their classroom members" on public.classroom_members
  for select to authenticated using (public.is_teacher_for_classroom(classroom_id));
create policy "teachers remove their classroom members" on public.classroom_members
  for delete to authenticated using (public.is_teacher_for_classroom(classroom_id));

-- ---------------------------------------------------------------------------
-- 3. Join codes: 8 chars, 32-symbol unambiguous alphabet (40 bits), from a CSPRNG.
-- ---------------------------------------------------------------------------
alter table public.classrooms add column if not exists join_code_expires_at timestamptz not null default (now() + interval '30 days');
alter table public.classrooms drop constraint if exists classrooms_join_code_check;

create or replace function public.new_classroom_join_code()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- 32 symbols, no I/O/0/1
  candidate text;
  bytes bytea;
begin
  loop
    bytes := extensions.gen_random_bytes(8);
    candidate := '';
    for i in 0..7 loop
      candidate := candidate || substr(alphabet, (get_byte(bytes, i) & 31) + 1, 1); -- 256 % 32 = 0: unbiased
    end loop;
    exit when not exists (select 1 from public.classrooms where join_code = candidate);
  end loop;
  return candidate;
end;
$$;

-- Replace every existing (weak, 6 hex char) code; teachers must re-share them.
update public.classrooms set join_code = public.new_classroom_join_code(), join_code_expires_at = now() + interval '30 days';
alter table public.classrooms add constraint classrooms_join_code_check
  check (join_code ~ '^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$');

create or replace function public.regenerate_join_code(p_classroom_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare fresh text;
begin
  if auth.uid() is null or not public.is_current_user_teacher() or not public.is_teacher_for_classroom(p_classroom_id) then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;
  fresh := public.new_classroom_join_code();
  update public.classrooms set join_code = fresh, join_code_expires_at = now() + interval '30 days' where id = p_classroom_id;
  return fresh;
end;
$$;

-- Per-user failed join tracking (internal; no client access).
create table if not exists public.join_attempts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  window_started_at timestamptz not null default now(),
  failed_count integer not null default 0,
  locked_until timestamptz
);
alter table public.join_attempts enable row level security;
revoke all on public.join_attempts from anon, authenticated;

-- Returns the classroom id, or NULL for any bad/expired code (uniform result).
-- A failure is returned, not raised: raising would roll back the failure counter.
-- 5 failures in 15 minutes lock the user out for 15 minutes (this raises).
create or replace function public.join_classroom(p_join_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  target_classroom uuid;
  attempt public.join_attempts%rowtype;
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'You must be signed in to join a class.' using errcode = '42501';
  end if;
  if public.is_current_user_teacher() then
    raise exception 'Teacher accounts cannot join a student classroom.' using errcode = '42501';
  end if;

  insert into public.join_attempts (user_id) values (uid) on conflict (user_id) do nothing;
  select * into attempt from public.join_attempts where user_id = uid for update;
  if attempt.locked_until is not null and attempt.locked_until > now() then
    raise exception 'Too many incorrect codes. Try again later.' using errcode = '54000';
  end if;

  if p_join_code is not null and char_length(p_join_code) <= 32 then
    select id into target_classroom from public.classrooms
    where join_code = upper(trim(p_join_code)) and join_code_expires_at > now();
  end if;

  if target_classroom is null then
    if attempt.window_started_at < now() - interval '15 minutes' then
      update public.join_attempts set window_started_at = now(), failed_count = 1, locked_until = null where user_id = uid;
    elsif attempt.failed_count + 1 >= 5 then
      update public.join_attempts set failed_count = failed_count + 1, locked_until = now() + interval '15 minutes' where user_id = uid;
    else
      update public.join_attempts set failed_count = failed_count + 1 where user_id = uid;
    end if;
    return null;
  end if;

  update public.join_attempts set failed_count = 0, locked_until = null, window_started_at = now() where user_id = uid;
  insert into public.classroom_members (classroom_id, student_id)
  values (target_classroom, uid)
  on conflict (classroom_id, student_id) do nothing;
  return target_classroom;
end;
$$;

-- ---------------------------------------------------------------------------
-- Generic limiter for edge functions that are not arena-specific (service role only).
-- ---------------------------------------------------------------------------
create table if not exists public.function_rate_limits (
  actor_key text not null,
  bucket text not null,
  window_started_at timestamptz not null default now(),
  request_count integer not null default 0,
  primary key (actor_key, bucket)
);
alter table public.function_rate_limits enable row level security;
revoke all on public.function_rate_limits from anon, authenticated;

create or replace function public.check_function_rate_limit(p_actor text, p_bucket text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare current_row public.function_rate_limits%rowtype;
begin
  insert into public.function_rate_limits (actor_key, bucket, request_count) values (p_actor, p_bucket, 0)
  on conflict (actor_key, bucket) do nothing;
  select * into current_row from public.function_rate_limits where actor_key = p_actor and bucket = p_bucket for update;
  if current_row.window_started_at < now() - make_interval(secs => p_window_seconds) then
    update public.function_rate_limits set window_started_at = now(), request_count = 1 where actor_key = p_actor and bucket = p_bucket;
    return true;
  end if;
  if current_row.request_count >= p_limit then return false; end if;
  update public.function_rate_limits set request_count = request_count + 1 where actor_key = p_actor and bucket = p_bucket;
  return true;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. Function grants. `revoke ... from public` does not remove the grants
--    Supabase's default privileges give to anon/authenticated.
-- ---------------------------------------------------------------------------
do $$
declare fn record;
begin
  for fn in
    select p.oid::regprocedure as sig
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prokind in ('f', 'p')
  loop
    execute format('revoke execute on function %s from public, anon', fn.sig);
  end loop;
end;
$$;

-- Called only with the service-role key by the edge functions (arenaAuth.ts,
-- arena-judge, arena-login, assistant), or only by triggers.
revoke execute on function public.check_arena_rate_limit(uuid) from authenticated;
revoke execute on function public.record_arena_login_attempt(text, boolean) from authenticated;
revoke execute on function public.can_arena_level_attempt(text, text) from authenticated;
revoke execute on function public.record_arena_level_attempt(text, text, boolean) from authenticated;
revoke execute on function public.check_function_rate_limit(text, text, integer, integer) from authenticated;
revoke execute on function public.touch_profile_activity() from authenticated;
revoke execute on function public.guard_profile_privileges() from authenticated;
grant execute on function public.check_function_rate_limit(text, text, integer, integer) to service_role;

-- Kept for authenticated: join_classroom, classroom_leaderboard, regenerate_join_code,
-- new_classroom_join_code (column default, evaluated as the inserting user) and the RLS helpers
-- is_classroom_member / is_teacher_for_classroom / teacher_teaches_student / is_current_user_teacher.
grant execute on function public.regenerate_join_code(uuid) to authenticated;
grant execute on function public.join_classroom(text) to authenticated;

-- Future functions created by this role start with no anon/authenticated execute.
alter default privileges in schema public revoke execute on functions from anon, authenticated;
