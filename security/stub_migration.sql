-- TEST-ONLY STUB (security suite). Real definitions live only in production.
-- RLS enabled, no policies: the teacher_classrooms migration installs them.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null unique,
  avatar_color text not null default '#46EA85',
  bio text not null default '',
  created_at timestamptz not null default now(),
  current_streak integer not null default 0,
  longest_streak integer not null default 0,
  last_active_date date
);
alter table public.profiles enable row level security;

create table public.step_completions (
  user_id uuid not null references auth.users(id) on delete cascade,
  module_id text not null,
  step_id text not null,
  primary key (user_id, step_id)
);
alter table public.step_completions enable row level security;

create table public.quiz_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  module_id text not null,
  score integer not null,
  total integer not null,
  passed boolean not null,
  attempted_at timestamptz not null default now()
);
alter table public.quiz_attempts enable row level security;
