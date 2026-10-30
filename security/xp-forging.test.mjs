// Regression test for the known XP-forging issue (security/NEEDS_FAIMS_INPUT.md #8, report row 9).
// LOCAL ONLY: refuses any URL that is not localhost. Uses dummy users it creates and deletes itself.
//
// Claim under test: a signed-in student can insert step_completions rows for module/step ids that
// do not exist, and classroom_leaderboard() counts them as XP and completion.
//
//   supabase start                       # from the repo root (local stack must be up, migrations applied)
//   node security/xp-forging.test.mjs    # exit 1 while the bug exists, exit 0 once it is fixed
//   node security/xp-forging.test.mjs --known   # exit 0 while the bug is still present (for CI until it is patched)
import { createClient } from '@supabase/supabase-js';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KNOWN = process.argv.includes('--known');
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

function localEnv() {
  if (process.env.SB_URL && process.env.SB_ANON && process.env.SB_SERVICE) {
    return { url: process.env.SB_URL, anon: process.env.SB_ANON, service: process.env.SB_SERVICE };
  }
  const r = spawnSync('supabase', ['status', '-o', 'json'], { encoding: 'utf8', cwd: root, shell: process.platform === 'win32' });
  if (r.status !== 0) throw new Error('`supabase status` failed - is the local stack running?\n' + r.stderr);
  const s = JSON.parse(r.stdout.slice(r.stdout.indexOf('{')));
  return { url: s.API_URL, anon: s.ANON_KEY, service: s.SERVICE_ROLE_KEY };
}
const env = localEnv();
if (!/^https?:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/.test(env.url)) {
  throw new Error(`Refusing to run: ${env.url} is not a local Supabase URL.`);
}

const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(env.url, env.service, opts);
const run = Math.random().toString(36).slice(2, 8);
const created = [];

async function dummyUser(label) {
  const email = `xpforge-${label}-${run}@example.test`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: `pw-${run}-${label}-Aa1!`, email_confirm: true });
  if (error) throw error;
  created.push(data.user.id);
  const client = createClient(env.url, env.anon, opts);
  const signIn = await client.auth.signInWithPassword({ email, password: `pw-${run}-${label}-Aa1!` });
  if (signIn.error) throw signIn.error;
  return { id: data.user.id, client };
}

let exitCode = 0;
try {
  const student = await dummyUser('student');
  const teacher = await dummyUser('teacher');

  // Same profile shape the app creates; teacher is verified the way an administrator would (service role).
  for (const [u, name] of [[student, `Forger${run}`], [teacher, `Teacher${run}`]]) {
    const { error } = await u.client.from('profiles').insert({ id: u.id, display_name: name, avatar_color: '#46EA85' });
    if (error) throw new Error('profile insert: ' + error.message);
  }
  const verify = await admin.from('profiles').update({ role: 'teacher', teacher_verified: true }).eq('id', teacher.id);
  if (verify.error) throw verify.error;

  const classroom = await teacher.client.from('classrooms').insert({ teacher_id: teacher.id, name: `XP test ${run}` }).select().single();
  if (classroom.error) throw new Error('classroom insert: ' + classroom.error.message);
  const join = await student.client.rpc('join_classroom', { p_join_code: classroom.data.join_code });
  if (join.error || !join.data) throw new Error('join_classroom failed: ' + (join.error?.message ?? 'null result'));

  const score = async () => {
    const { data, error } = await teacher.client.rpc('classroom_leaderboard', { p_classroom_id: classroom.data.id });
    if (error) throw error;
    const row = data.find((r) => r.student_id === student.id);
    return { xp: Number(row.xp), completion: Number(row.completion_percent) };
  };

  const before = await score();

  // Invented ids: no module named "forged-N" exists anywhere in src/data/modules.
  const suffixes = ['article', 'flashcards', 'video', 'game', 'quiz'];
  const fake = [];
  for (let m = 0; m < 7; m++) for (const s of suffixes) fake.push({ user_id: student.id, module_id: `forged-${run}-${m}`, step_id: `forged-${run}-${m}-${s}` });
  const insert = await student.client.from('step_completions').insert(fake);
  const after = insert.error ? before : await score();

  console.log(`insert of ${fake.length} invented step_completions rows: ${insert.error ? 'REJECTED - ' + insert.error.message : 'accepted'}`);
  console.log(`leaderboard before: xp=${before.xp} completion=${before.completion}%`);
  console.log(`leaderboard after : xp=${after.xp} completion=${after.completion}%`);

  const forged = after.xp > before.xp;
  if (forged) {
    console.log(`\nVULNERABLE: invented module/step ids raised the score by ${after.xp - before.xp} XP.`);
    exitCode = KNOWN ? 0 : 1;
  } else {
    console.log('\nNOT VULNERABLE: invented ids did not change the leaderboard.');
  }
} catch (e) {
  console.error('Test could not run:', e.message);
  exitCode = 2;
} finally {
  for (const id of created) await admin.auth.admin.deleteUser(id); // cascades profiles, classrooms, progress rows
}
process.exit(exitCode);
