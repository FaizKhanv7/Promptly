// Regression test: invented progress is rejected at the database boundary.
// Companion to xp-forging.test.mjs (which only checks the leaderboard score and stays unchanged).
//
// Asserts, for a dummy student in a dummy classroom, all of:
//   1. inserting step_completions with invented module/step ids fails with a foreign-key error (23503);
//   2. the same for a quiz attempt on an invented module;
//   3. no invented row remains in the tables (checked with the service role);
//   4. the classroom leaderboard is unchanged.
// LOCAL ONLY: refuses any URL that is not localhost. Run with the local stack up and migrations applied:
//   node security/catalog-rejection.test.mjs     # exit 0 = rejected, 1 = something got through, 2 = could not run
import { createClient } from '@supabase/supabase-js';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const r = spawnSync('supabase', ['status', '-o', 'json'], { encoding: 'utf8', cwd: root, shell: process.platform === 'win32' });
if (r.status !== 0) throw new Error('`supabase status` failed - is the local stack running?\n' + r.stderr);
const st = JSON.parse(r.stdout.slice(r.stdout.indexOf('{')));
if (!/^https?:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/.test(st.API_URL)) throw new Error(`Refusing to run: ${st.API_URL} is not a local Supabase URL.`);

const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(st.API_URL, st.SERVICE_ROLE_KEY, opts);
const run = Math.random().toString(36).slice(2, 8);
const created = [];
const failures = [];
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' -> ' + detail : ''}`);
  if (!ok) failures.push(name);
};

async function dummyUser(label) {
  const email = `catalog-${label}-${run}@example.test`;
  const password = `pw-${run}-${label}-Aa1!`;
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  created.push(data.user.id);
  const client = createClient(st.API_URL, st.ANON_KEY, opts);
  const signIn = await client.auth.signInWithPassword({ email, password });
  if (signIn.error) throw signIn.error;
  return { id: data.user.id, client };
}

let exitCode = 0;
try {
  const student = await dummyUser('student');
  const teacher = await dummyUser('teacher');
  for (const [u, name] of [[student, `Rej${run}`], [teacher, `RejT${run}`]]) {
    const { error } = await u.client.from('profiles').insert({ id: u.id, display_name: name, avatar_color: '#46EA85' });
    if (error) throw new Error('profile insert: ' + error.message);
  }
  const verify = await admin.from('profiles').update({ role: 'teacher', teacher_verified: true }).eq('id', teacher.id);
  if (verify.error) throw verify.error;
  const classroom = await teacher.client.from('classrooms').insert({ teacher_id: teacher.id, name: `Rejection ${run}` }).select().single();
  if (classroom.error) throw new Error('classroom insert: ' + classroom.error.message);
  const join = await student.client.rpc('join_classroom', { p_join_code: classroom.data.join_code });
  if (join.error || !join.data) throw new Error('join_classroom failed: ' + (join.error?.message ?? 'null result'));

  const board = async () => {
    const { data, error } = await teacher.client.rpc('classroom_leaderboard', { p_classroom_id: classroom.data.id });
    if (error) throw error;
    const row = data.find((x) => x.student_id === student.id);
    return { xp: Number(row.xp), completion: Number(row.completion_percent) };
  };
  const before = await board();

  const inventedModules = Array.from({ length: 7 }, (_, i) => `forged-${run}-${i}`);
  const steps = ['article', 'flashcards', 'video', 'game', 'quiz'];
  const fakeSteps = inventedModules.flatMap((m) => steps.map((s) => ({ user_id: student.id, module_id: m, step_id: `${m}-${s}` })));

  const stepInsert = await student.client.from('step_completions').insert(fakeSteps);
  check('1 invented step_completions insert is rejected', !!stepInsert.error);
  check('1b ...with a foreign-key violation (23503) on step_completions_catalog_fkey', stepInsert.error?.code === '23503' && /step_completions_catalog_fkey/.test(stepInsert.error.message), `${stepInsert.error?.code} ${stepInsert.error?.message}`);

  const quizInsert = await student.client.from('quiz_attempts').insert({ user_id: student.id, module_id: inventedModules[0], score: 1, total: 1, passed: true });
  check('2 quiz attempt on an invented module is rejected with 23503', quizInsert.error?.code === '23503', `${quizInsert.error?.code} ${quizInsert.error?.message}`);

  const leftSteps = await admin.from('step_completions').select('step_id').eq('user_id', student.id);
  const leftQuiz = await admin.from('quiz_attempts').select('id').eq('user_id', student.id);
  check('3 no invented rows remain', !leftSteps.error && !leftQuiz.error && leftSteps.data.length === 0 && leftQuiz.data.length === 0, `step_completions=${leftSteps.data?.length}, quiz_attempts=${leftQuiz.data?.length}`);

  const after = await board();
  check('4 leaderboard unchanged', after.xp === before.xp && after.completion === before.completion, `xp ${before.xp} -> ${after.xp}, completion ${before.completion}% -> ${after.completion}%`);
} catch (e) {
  console.error('Test could not run:', e.message);
  exitCode = 2;
} finally {
  for (const id of created) await admin.auth.admin.deleteUser(id);
}
if (exitCode === 0 && failures.length) exitCode = 1;
console.log(exitCode === 0 ? '\nOK: invented progress is rejected at the database boundary.' : exitCode === 1 ? `\nFAILED: ${failures.length} check(s) failed.` : '');
process.exit(exitCode);
