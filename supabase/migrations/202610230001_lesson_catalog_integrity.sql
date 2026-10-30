-- Lesson catalog integrity: progress rows may only reference real modules and steps.
--
-- Source of truth is src/data/modules.ts: MODULES (7 ids) x STEP_ORDER (5 steps),
-- and stepId(module, step) = '<module>-<step>'. security/catalog-drift.test.mjs
-- fails if the rows below stop matching that file, so adding a module means
-- adding it here too (a new migration inserting into lesson_modules).
--
-- Before this, any signed-in student could insert step_completions with invented
-- ids and classroom_leaderboard() scored them (security/xp-forging.test.mjs).
--
-- The foreign keys are NOT VALID: they reject every new or updated row but do not
-- scan rows that already exist, so this migration cannot fail on production data.
-- Rows forged before this migration keep counting until cleaned (see the query at
-- the bottom) and can then be checked with ALTER TABLE ... VALIDATE CONSTRAINT.

create table if not exists public.lesson_modules (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

create table if not exists public.lesson_steps (
  module_id text not null references public.lesson_modules(id) on delete cascade,
  step text not null check (step in ('article', 'flashcards', 'video', 'game', 'quiz')),
  step_id text generated always as (module_id || '-' || step) stored,
  primary key (module_id, step),
  unique (module_id, step_id)
);

insert into public.lesson_modules (id) values
  ('fundamentals'), ('tools'), ('ethics'), ('real-world'), ('creativity'), ('future'), ('sustainability')
on conflict do nothing;

insert into public.lesson_steps (module_id, step)
select m.id, s.step
from public.lesson_modules m
cross join (values ('article'), ('flashcards'), ('video'), ('game'), ('quiz')) as s(step)
on conflict do nothing;

-- Read-only reference data: readable by signed-in users, writable by nobody but admins.
alter table public.lesson_modules enable row level security;
alter table public.lesson_steps enable row level security;
drop policy if exists "signed-in users read lesson modules" on public.lesson_modules;
create policy "signed-in users read lesson modules" on public.lesson_modules for select to authenticated using (true);
drop policy if exists "signed-in users read lesson steps" on public.lesson_steps;
create policy "signed-in users read lesson steps" on public.lesson_steps for select to authenticated using (true);
revoke all on public.lesson_modules, public.lesson_steps from anon, authenticated;
grant select on public.lesson_modules, public.lesson_steps to authenticated;

-- step_completions: the (module_id, step_id) pair must be a catalog step. This also
-- rejects a step_id that belongs to a different module than the row claims.
-- Constraint names are only unique per table, so each existence check is scoped with conrelid:
-- a same-named constraint on another table must not suppress the one needed here.
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'step_completions_catalog_fkey' and conrelid = 'public.step_completions'::regclass) then
    alter table public.step_completions
      add constraint step_completions_catalog_fkey
      foreign key (module_id, step_id) references public.lesson_steps (module_id, step_id) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'quiz_attempts_module_fkey' and conrelid = 'public.quiz_attempts'::regclass) then
    alter table public.quiz_attempts
      add constraint quiz_attempts_module_fkey
      foreign key (module_id) references public.lesson_modules (id) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'quiz_question_attempts_module_fkey' and conrelid = 'public.quiz_question_attempts'::regclass) then
    alter table public.quiz_question_attempts
      add constraint quiz_question_attempts_module_fkey
      foreign key (module_id) references public.lesson_modules (id) not valid;
  end if;
end;
$$;

-- Existing rows that violate the catalog (run read-only on production before deciding to
-- delete them and validate the constraints):
--   select user_id, module_id, step_id from public.step_completions sc
--    where not exists (select 1 from public.lesson_steps ls
--                       where ls.module_id = sc.module_id and ls.step_id = sc.step_id);
