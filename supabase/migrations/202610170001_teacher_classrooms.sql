-- Professional classroom features. These policies deliberately scope teacher
-- reads to students enrolled in one of that teacher's classrooms.

alter table public.profiles add column if not exists role text not null default 'student'
  check (role in ('student', 'teacher'));
alter table public.profiles add column if not exists last_active_at timestamptz;

-- Older Neuron deployments did not record a progress timestamp. It is useful
-- for the roster and does not change the existing primary key/upsert behavior.
alter table public.step_completions add column if not exists completed_at timestamptz not null default now();

create table if not exists public.classrooms (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  join_code text not null unique check (join_code ~ '^[A-Z0-9]{6}$'),
  created_at timestamptz not null default now()
);

create or replace function public.new_classroom_join_code()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare candidate text;
begin
  loop
    candidate := upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
    exit when not exists (select 1 from public.classrooms where join_code = candidate);
  end loop;
  return candidate;
end;
$$;

alter table public.classrooms alter column join_code set default public.new_classroom_join_code();

create table if not exists public.classroom_members (
  classroom_id uuid not null references public.classrooms(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (classroom_id, student_id)
);

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  classroom_id uuid not null references public.classrooms(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 160),
  module_id text,
  lab_id text,
  due_date timestamptz,
  created_at timestamptz not null default now(),
  check (num_nonnulls(module_id, lab_id) = 1)
);

-- Individual answers are needed for useful, privacy-scoped insights. The
-- aggregate quiz_attempts table remains the source of a student's own score.
create table if not exists public.quiz_question_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  module_id text not null,
  question_id text not null,
  selected_index smallint not null check (selected_index >= 0),
  is_correct boolean not null,
  attempted_at timestamptz not null default now()
);

create index if not exists classrooms_teacher_idx on public.classrooms (teacher_id, created_at desc);
create index if not exists classroom_members_student_idx on public.classroom_members (student_id, joined_at desc);
create index if not exists assignments_classroom_due_idx on public.assignments (classroom_id, due_date);
create index if not exists quiz_question_attempts_user_idx on public.quiz_question_attempts (user_id, attempted_at desc);
create index if not exists quiz_question_attempts_question_idx on public.quiz_question_attempts (module_id, question_id);
create index if not exists step_completions_user_completed_idx on public.step_completions (user_id, completed_at desc);

create or replace function public.is_classroom_member(p_classroom_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.classroom_members
    where classroom_id = p_classroom_id and student_id = auth.uid()
  );
$$;

create or replace function public.is_teacher_for_classroom(p_classroom_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.classrooms
    where id = p_classroom_id and teacher_id = auth.uid()
  );
$$;

create or replace function public.teacher_teaches_student(p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.classrooms classroom
    join public.classroom_members member on member.classroom_id = classroom.id
    where classroom.teacher_id = auth.uid() and member.student_id = p_student_id
  );
$$;

create or replace function public.is_current_user_teacher()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role = 'teacher' from public.profiles where id = auth.uid()), false);
$$;

-- Joining through an RPC prevents students from inserting arbitrary members
-- and gives a helpful error for a mistyped or expired code.
create or replace function public.join_classroom(p_join_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare target_classroom uuid;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in to join a class.' using errcode = '42501';
  end if;
  if public.is_current_user_teacher() then
    raise exception 'Teacher accounts cannot join a student classroom.' using errcode = '42501';
  end if;
  select id into target_classroom from public.classrooms where join_code = upper(trim(p_join_code));
  if target_classroom is null then
    raise exception 'No classroom uses that join code.' using errcode = 'P0001';
  end if;
  insert into public.classroom_members (classroom_id, student_id)
  values (target_classroom, auth.uid())
  on conflict (classroom_id, student_id) do nothing;
  return target_classroom;
end;
$$;

-- A member can see classmates only through this deliberately small RPC. Raw
-- progress rows remain private to the student and their classroom teacher.
create or replace function public.classroom_leaderboard(p_classroom_id uuid)
returns table (student_id uuid, display_name text, xp integer, completion_percent integer)
language sql
stable
security definer
set search_path = public
as $$
  select
    member.student_id,
    profile.display_name,
    (
      coalesce((
        select sum(case
          when completion.step_id like '%-article' then 25
          when completion.step_id like '%-flashcards' then 15
          when completion.step_id like '%-video' then 15
          when completion.step_id like '%-game' then 20
          when completion.step_id like '%-quiz' then 50
          else 0 end)
        from public.step_completions completion
        where completion.user_id = member.student_id
      ), 0)
      + 50 * coalesce((
        select count(*) from (
          select module_id
          from public.step_completions completion
          where completion.user_id = member.student_id
          group by module_id
          having count(distinct step_id) = 5
        ) mastered
      ), 0)
    )::integer as xp,
    round(100.0 * coalesce((select count(*) from public.step_completions completion where completion.user_id = member.student_id), 0) / 35.0)::integer as completion_percent
  from public.classroom_members member
  join public.profiles profile on profile.id = member.student_id
  where member.classroom_id = p_classroom_id
    and (public.is_classroom_member(p_classroom_id) or public.is_teacher_for_classroom(p_classroom_id))
  order by xp desc, profile.display_name asc;
$$;

revoke all on function public.is_classroom_member(uuid) from public;
revoke all on function public.is_teacher_for_classroom(uuid) from public;
revoke all on function public.teacher_teaches_student(uuid) from public;
revoke all on function public.is_current_user_teacher() from public;
revoke all on function public.new_classroom_join_code() from public;
revoke all on function public.join_classroom(text) from public;
revoke all on function public.classroom_leaderboard(uuid) from public;
grant execute on function public.join_classroom(text) to authenticated;
grant execute on function public.classroom_leaderboard(uuid) to authenticated;

alter table public.classrooms enable row level security;
alter table public.classroom_members enable row level security;
alter table public.assignments enable row level security;
alter table public.quiz_question_attempts enable row level security;
alter table public.profiles enable row level security;
alter table public.step_completions enable row level security;
alter table public.quiz_attempts enable row level security;

-- Replace legacy broad policies on the private learner tables. The public
-- leaderboard should use its aggregate view/RPC rather than direct profiles.
do $$
declare policy_record record;
begin
  for policy_record in
    select tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in ('profiles', 'step_completions', 'quiz_attempts')
  loop
    execute format('drop policy if exists %I on public.%I', policy_record.policyname, policy_record.tablename);
  end loop;
end;
$$;

create policy "teachers manage their classrooms" on public.classrooms
  for all to authenticated
  using (teacher_id = auth.uid())
  with check (teacher_id = auth.uid() and public.is_current_user_teacher());
create policy "students read joined classrooms" on public.classrooms
  for select to authenticated using (public.is_classroom_member(id));

create policy "students read their classroom membership" on public.classroom_members
  for select to authenticated using (student_id = auth.uid());
create policy "teachers manage their classroom members" on public.classroom_members
  for all to authenticated
  using (public.is_teacher_for_classroom(classroom_id))
  with check (public.is_teacher_for_classroom(classroom_id));

create policy "students read classroom assignments" on public.assignments
  for select to authenticated using (public.is_classroom_member(classroom_id));
create policy "teachers manage classroom assignments" on public.assignments
  for all to authenticated
  using (public.is_teacher_for_classroom(classroom_id))
  with check (public.is_teacher_for_classroom(classroom_id));

create policy "students read and edit their profile" on public.profiles
  for select to authenticated using (id = auth.uid());
create policy "students create their profile" on public.profiles
  for insert to authenticated with check (id = auth.uid());
create policy "students update their profile" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "teachers read profiles in their classrooms" on public.profiles
  for select to authenticated using (public.teacher_teaches_student(id));

create policy "students read their progress" on public.step_completions
  for select to authenticated using (user_id = auth.uid());
create policy "students write their progress" on public.step_completions
  for insert to authenticated with check (user_id = auth.uid());
create policy "students update their progress" on public.step_completions
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "students delete their progress" on public.step_completions
  for delete to authenticated using (user_id = auth.uid());
create policy "teachers read classroom progress" on public.step_completions
  for select to authenticated using (public.teacher_teaches_student(user_id));

create policy "students read their quiz attempts" on public.quiz_attempts
  for select to authenticated using (user_id = auth.uid());
create policy "students write their quiz attempts" on public.quiz_attempts
  for insert to authenticated with check (user_id = auth.uid());
create policy "students delete their quiz attempts" on public.quiz_attempts
  for delete to authenticated using (user_id = auth.uid());
create policy "teachers read classroom quiz attempts" on public.quiz_attempts
  for select to authenticated using (public.teacher_teaches_student(user_id));

create policy "students read their question attempts" on public.quiz_question_attempts
  for select to authenticated using (user_id = auth.uid());
create policy "students write their question attempts" on public.quiz_question_attempts
  for insert to authenticated with check (user_id = auth.uid());
create policy "students delete their question attempts" on public.quiz_question_attempts
  for delete to authenticated using (user_id = auth.uid());
create policy "teachers read classroom question attempts" on public.quiz_question_attempts
  for select to authenticated using (public.teacher_teaches_student(user_id));

drop policy if exists "teachers read classroom arena attempts" on public.arena_attempts;
create policy "teachers read classroom arena attempts" on public.arena_attempts
  for select to authenticated using (user_id is not null and public.teacher_teaches_student(user_id));

-- Keep roster activity current whenever a learner records a quiz answer.
create or replace function public.touch_profile_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles set last_active_at = now(), last_active_date = current_date where id = new.user_id;
  return new;
end;
$$;
drop trigger if exists quiz_question_attempts_touch_profile on public.quiz_question_attempts;
create trigger quiz_question_attempts_touch_profile
after insert on public.quiz_question_attempts
for each row execute function public.touch_profile_activity();
