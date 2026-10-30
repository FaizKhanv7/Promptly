-- Base learner tables: profiles, step_completions, quiz_attempts.
--
-- These existed in production before the migrations were tracked, so every
-- statement is idempotent (`if not exists`) and a no-op against that database.
-- On an empty database this runs first, which lets the later migrations
-- (classrooms, hardening) add role / teacher_* / completed_at and the RLS
-- policies on top. Columns those migrations add are intentionally not here.
--
-- Shape is derived from the client (ProfileContext.tsx, ProgressContext.tsx,
-- classrooms.ts) and from the policies and triggers in later migrations.
-- RLS is enabled with no policies, which denies everything until
-- 202610170001_teacher_classrooms.sql installs the real ones.

-- ---------------------------------------------------------------------------
-- profiles: one row per auth user, created by the client after sign-up.
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 48),
  avatar_color text not null default '#46EA85' check (avatar_color ~ '^#[0-9A-Fa-f]{6}$'),
  bio text not null default '' check (char_length(bio) <= 500),
  created_at timestamptz not null default now(),
  current_streak integer not null default 0 check (current_streak >= 0),
  longest_streak integer not null default 0 check (longest_streak >= 0),
  -- A calendar day: touch_profile_activity() assigns current_date to it.
  last_active_date date
);

-- The client maps unique violation 23505 to "That display name is already taken."
create unique index if not exists profiles_display_name_lower_key on public.profiles (lower(btrim(display_name)));

alter table public.profiles enable row level security;

-- ---------------------------------------------------------------------------
-- step_completions: lesson steps a learner has finished.
-- The client upserts without onConflict, so (user_id, step_id) must be the key.
-- step_id looks like '<module-id>-<step>' and module_id is derived from it.
-- ---------------------------------------------------------------------------
create table if not exists public.step_completions (
  user_id uuid not null references auth.users(id) on delete cascade,
  module_id text not null check (module_id <> ''),
  step_id text not null check (step_id <> ''),
  primary key (user_id, step_id)
);

create index if not exists step_completions_module_idx on public.step_completions (module_id);

alter table public.step_completions enable row level security;

-- ---------------------------------------------------------------------------
-- quiz_attempts: one aggregate row per submitted quiz (history is kept; the
-- client reads them ordered by attempted_at and keeps the best per module).
-- ---------------------------------------------------------------------------
create table if not exists public.quiz_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  module_id text not null check (module_id <> ''),
  score integer not null check (score >= 0),
  total integer not null check (total >= 0),
  passed boolean not null,
  attempted_at timestamptz not null default now(),
  check (score <= total)
);

create index if not exists quiz_attempts_user_attempted_idx on public.quiz_attempts (user_id, attempted_at);

alter table public.quiz_attempts enable row level security;
