-- Live arena persistence. Apply with `supabase db push` after linking a project.
create table if not exists public.arena_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  level_id text not null check (level_id in ('hallucination', 'bias', 'prompt_quality', 'sycophancy', 'instruction_leakage', 'overconfidence')),
  transcript jsonb not null default '[]'::jsonb,
  score integer not null check (score between 0 and 100),
  found boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.arena_attempts enable row level security;
create policy "arena attempts are private" on public.arena_attempts for select to authenticated using (auth.uid() = user_id);
create policy "users may add their arena attempts" on public.arena_attempts for insert to authenticated with check (auth.uid() = user_id);
create index if not exists arena_attempts_user_created_idx on public.arena_attempts (user_id, created_at desc);

-- Functions use the service-role client to call this RPC. It atomically keeps
-- one rolling request window per user and avoids trusting a client-side limit.
create table if not exists public.arena_rate_limits (
  user_id uuid primary key references auth.users(id) on delete cascade,
  window_started_at timestamptz not null default now(),
  request_count integer not null default 0 check (request_count >= 0)
);
alter table public.arena_rate_limits enable row level security;

create or replace function public.check_arena_rate_limit(p_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  current_row public.arena_rate_limits%rowtype;
begin
  insert into public.arena_rate_limits (user_id, window_started_at, request_count)
  values (p_user_id, now(), 1)
  on conflict (user_id) do nothing;
  select * into current_row from public.arena_rate_limits where user_id = p_user_id for update;
  if current_row.window_started_at < now() - interval '1 minute' then
    update public.arena_rate_limits set window_started_at = now(), request_count = 1 where user_id = p_user_id;
    return true;
  end if;
  if current_row.request_count >= 20 then return false; end if;
  update public.arena_rate_limits set request_count = request_count + 1 where user_id = p_user_id;
  return true;
end;
$$;
revoke all on function public.check_arena_rate_limit(uuid) from public;
grant execute on function public.check_arena_rate_limit(uuid) to service_role;
