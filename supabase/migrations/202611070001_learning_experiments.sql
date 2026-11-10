-- Private learning evidence; no prompts, emails, or classroom text are stored here.
create table if not exists public.learning_events (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  concept text not null check (concept in ('fundamentals','tools','ethics','real-world','creativity','future','sustainability')),
  activity text not null check (length(activity) < 120),
  correct boolean,
  source text not null check (source in ('tour','lesson','quiz','arena','lab')),
  at timestamptz not null default now()
);
alter table public.learning_events enable row level security;
create policy "Read own learning events" on public.learning_events for select to authenticated using (user_id = auth.uid());
create policy "Write own learning events" on public.learning_events for insert to authenticated with check (user_id = auth.uid());
create policy "Update own learning events" on public.learning_events for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create index if not exists learning_events_user_time on public.learning_events(user_id, at desc);
grant select, insert, update on public.learning_events to authenticated;

-- Shared, durable guest budget. Only the service role can reserve calls.
create table if not exists public.learning_api_budgets (
  bucket text primary key,
  used integer not null default 0,
  expires_at timestamptz not null
);
alter table public.learning_api_budgets enable row level security;
revoke all on public.learning_api_budgets from public, anon, authenticated;
create or replace function public.reserve_learning_calls(p_actor text, p_units integer, p_daily_limit integer default 300)
returns boolean language plpgsql security definer set search_path = public as $$
declare minute_key text; day_key text; current_used integer;
begin
  if p_units is null or p_actor is null or p_daily_limit is null or p_units not between 1 and 2 or length(p_actor) <> 64 or p_daily_limit not between 1 and 10000 then return false; end if;
  -- The same lock order makes the two reservations atomic across edge instances.
  perform pg_advisory_xact_lock(17072026);
  delete from learning_api_budgets where expires_at < now();
  minute_key := 'actor:' || p_actor || ':' || to_char(now() at time zone 'UTC', 'YYYYMMDDHH24MI');
  day_key := 'global:' || to_char(now() at time zone 'UTC', 'YYYYMMDD');
  select used into current_used from learning_api_budgets where bucket = minute_key;
  if coalesce(current_used, 0) + p_units > 12 then return false; end if;
  select used into current_used from learning_api_budgets where bucket = day_key;
  if coalesce(current_used, 0) + p_units > p_daily_limit then return false; end if;
  insert into learning_api_budgets values (minute_key, p_units, now() + interval '2 minutes')
    on conflict(bucket) do update set used = learning_api_budgets.used + p_units;
  insert into learning_api_budgets values (day_key, p_units, now() + interval '1 day')
    on conflict(bucket) do update set used = learning_api_budgets.used + p_units;
  return true;
end; $$;
revoke all on function public.reserve_learning_calls(text, integer, integer) from public, anon, authenticated;
grant execute on function public.reserve_learning_calls(text, integer, integer) to service_role;
