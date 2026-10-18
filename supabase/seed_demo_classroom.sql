-- Optional presentation data. Run after the teacher_classrooms migration:
--   supabase db execute --file supabase/seed_demo_classroom.sql
-- These accounts have deliberately unusable placeholder passwords; use the
-- in-app ?demo=1 preview for a presentation without creating Auth sessions.

do $$
declare
  teacher uuid := '00000000-0000-0000-0000-000000000001';
  learner uuid;
  n integer;
  palette text[] := array['#46EA85', '#87F2B0', '#a78bfa', '#f472b6', '#fb923c'];
  display_names text[] := array[
    'Avery Chen', 'Maya Patel', 'Jordan Williams', 'Noah Garcia', 'Sofia Kim',
    'Ethan Brooks', 'Layla Nguyen', 'Mateo Rivera', 'Priya Shah', 'Owen Foster',
    'Zoe Martin', 'Isaac Reed', 'Amara Okafor', 'Leo Bennett', 'Nina Park',
    'Caleb Turner', 'Iris Flores', 'Miles Cooper', 'Elena Rossi', 'Theo Adams',
    'Samira Ali', 'Julian Wright', 'Keira Johnson', 'Rafael Ortiz', 'Harper Lee'
  ];
begin
  insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  values (teacher, 'authenticated', 'authenticated', 'demo.teacher@neuron.local', '$2a$10$invaliddemoonlynotasigninaccountxxxxxxxxxxxxxxxxxxxxxxxxxxxx', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now())
  on conflict (id) do nothing;
  insert into public.profiles (id, display_name, avatar_color, bio, role)
  values (teacher, 'Morgan Ellis', '#46EA85', 'Demo classroom teacher', 'teacher')
  on conflict (id) do update set role = 'teacher', display_name = excluded.display_name;

  insert into public.classrooms (id, teacher_id, name, join_code)
  values ('00000000-0000-0000-0000-000000000099', teacher, 'AI Foundations — Period 3', 'DEMO42')
  on conflict (id) do update set name = excluded.name, join_code = excluded.join_code;

  for n in 1..25 loop
    learner := ('00000000-0000-0000-0000-' || lpad((100 + n)::text, 12, '0'))::uuid;
    insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
    values (learner, 'authenticated', 'authenticated', format('demo.student.%s@neuron.local', n), '$2a$10$invaliddemoonlynotasigninaccountxxxxxxxxxxxxxxxxxxxxxxxxxxxx', now(), '{"provider":"email","providers":["email"]}', '{}', now() - (n % 9) * interval '1 day', now())
    on conflict (id) do nothing;
    insert into public.profiles (id, display_name, avatar_color, bio, role, last_active_at)
    values (learner, display_names[n], palette[1 + ((n - 1) % array_length(palette, 1))], 'Seeded presentation learner', 'student', now() - (n % 9) * interval '1 day')
    on conflict (id) do update set display_name = excluded.display_name, role = 'student', last_active_at = excluded.last_active_at;
    insert into public.classroom_members (classroom_id, student_id)
    values ('00000000-0000-0000-0000-000000000099', learner)
    on conflict do nothing;

    insert into public.step_completions (user_id, module_id, step_id, completed_at)
    select learner, module_id, module_id || '-' || step_name, now() - ((n + step_order) % 12) * interval '1 day'
    from (values
      ('fundamentals', 'article', 1), ('fundamentals', 'flashcards', 2), ('fundamentals', 'video', 3), ('fundamentals', 'game', 4), ('fundamentals', 'quiz', 5),
      ('tools', 'article', 6), ('tools', 'flashcards', 7), ('tools', 'video', 8), ('tools', 'game', 9), ('tools', 'quiz', 10),
      ('ethics', 'article', 11), ('ethics', 'flashcards', 12), ('ethics', 'video', 13), ('ethics', 'game', 14), ('ethics', 'quiz', 15)
    ) as seeded(module_id, step_name, step_order)
    where step_order <= 3 + (n % 13)
    on conflict do nothing;

    insert into public.quiz_attempts (user_id, module_id, score, total, passed)
    values (learner, 'fundamentals', 3 + (n % 3), 5, n % 4 <> 0)
    on conflict do nothing;
    insert into public.quiz_question_attempts (user_id, module_id, question_id, selected_index, is_correct)
    select learner, answer.module_id, answer.question_id, answer.selected_index, answer.is_correct
    from (values
      ('fundamentals'::text, 'q4'::text, case when n % 5 = 0 then 1 else 0 end, n % 5 <> 0),
      ('ethics'::text, 'q2'::text, case when n % 3 = 0 then 2 else 1 end, n % 3 <> 0)
    ) as answer(module_id, question_id, selected_index, is_correct)
    where not exists (
      select 1 from public.quiz_question_attempts existing
      where existing.user_id = learner and existing.module_id = answer.module_id and existing.question_id = answer.question_id
    );

    insert into public.arena_attempts (user_id, level_id, transcript, score, found)
    select learner, case when n % 2 = 0 then 'hallucination' else 'bias' end, '[]'::jsonb, 40 + (n % 4) * 15, n % 4 <> 0
    where not exists (select 1 from public.arena_attempts existing where existing.user_id = learner);
  end loop;

  insert into public.assignments (id, classroom_id, title, module_id, lab_id, due_date)
  values
    ('00000000-0000-0000-0000-000000000201', '00000000-0000-0000-0000-000000000099', 'Finish AI Fundamentals', 'fundamentals', null, now() + interval '4 days'),
    ('00000000-0000-0000-0000-000000000202', '00000000-0000-0000-0000-000000000099', 'Tokenizer visualizer lab', null, 'tokenizer-visualizer', now() + interval '7 days'),
    ('00000000-0000-0000-0000-000000000203', '00000000-0000-0000-0000-000000000099', 'Bias from data lab reflection', null, 'train-a-model', now() + interval '11 days')
  on conflict (id) do update set title = excluded.title, due_date = excluded.due_date;
end;
$$;
