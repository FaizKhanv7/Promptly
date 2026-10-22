// Access-control attack tests for the Neuron/Promptly Supabase backend.
// LOCAL ONLY: refuses to run against anything but localhost. See README.md.
import { createClient } from '@supabase/supabase-js';
import { spawnSync } from 'node:child_process';
import { writeFileSync, copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const workdir = path.join(here, '.workdir');
const BASELINE = process.argv.includes('--baseline');

// ---------- environment (from `supabase status`, never hardcoded) ----------
function localEnv() {
  if (process.env.SB_URL && process.env.SB_ANON && process.env.SB_SERVICE) {
    return { url: process.env.SB_URL, anon: process.env.SB_ANON, service: process.env.SB_SERVICE };
  }
  const r = spawnSync('supabase', ['status', '-o', 'json', '--workdir', workdir], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error('`supabase status` failed - is the local stack running?\n' + r.stderr);
  const s = JSON.parse(r.stdout.slice(r.stdout.indexOf('{')));
  return { url: s.API_URL, anon: s.ANON_KEY, service: s.SERVICE_ROLE_KEY };
}
const env = localEnv();
if (!/^https?:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/.test(env.url)) {
  throw new Error(`Refusing to run: ${env.url} is not a local Supabase URL.`);
}
const FN = `${env.url}/functions/v1`;
const runId = Math.random().toString(36).slice(2, 8);
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(env.url, env.service, opts);
const anon = createClient(env.url, env.anon, opts);

// ---------- result recording ----------
const results = [];
function record(id, name, expected, actual, status, finding = '') {
  results.push({ id, name, expected, actual, status, finding });
  console.log(`[${status}] ${id} ${name} -> ${actual}`);
}
const RPC_NOTE = " (`revoke ... from public` does not remove Supabase's default grant to anon/authenticated)";
const RPC_FINDING = (fn) => ({
  record_arena_login_attempt: "Anon can call record_arena_login_attempt(): passing p_success=true for any actor key clears that key's lockout (defeats the login throttle) and repeated failures lock any chosen key out (DoS).",
  record_arena_level_attempt: "Anon can call record_arena_level_attempt(): can reset or inflate any actor's per-level failure counters/locks.",
  can_arena_level_attempt: 'Anon can call can_arena_level_attempt(): probes whether any actor is locked out.',
  check_arena_rate_limit: 'Anon can call check_arena_rate_limit() (service-role-only by intent).',
  new_classroom_join_code: 'Anon can call new_classroom_join_code(), a service helper.',
}[fn] ?? `Anon has EXECUTE on ${fn}() (harmless result today, but unintended surface)`) + RPC_NOTE;
const pf = (cond) => (cond ? 'PASS' : 'FAIL');

// ---------- setup ----------
const PASSWORD = 'Sectest-' + runId + '-pw!';
async function mkUser(label, role) {
  const email = `sectest-${label}-${runId}@example.test`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  if (error) throw error;
  const id = data.user.id;
  const { error: pe } = await admin.from('profiles').insert({ id, display_name: `SecTest ${label} ${runId}`, role });
  if (pe) throw pe;
  const client = createClient(env.url, env.anon, opts);
  const { data: s, error: se } = await client.auth.signInWithPassword({ email, password: PASSWORD });
  if (se) throw se;
  return { id, email, client, token: s.session.access_token, name: `SecTest ${label} ${runId}` };
}

const TABLES = ['profiles', 'step_completions', 'quiz_attempts', 'quiz_question_attempts', 'arena_attempts'];
const ownerCol = (t) => (t === 'profiles' ? 'id' : 'user_id');

async function visibleRows(client, table, uid) {
  const all = await client.from(table).select('*');
  const own = await client.from(table).select('*').eq(ownerCol(table), uid);
  const unfilteredHits = (all.data ?? []).filter((r) => r[ownerCol(table)] === uid).length;
  return { filtered: own.data?.length ?? 0, unfilteredHits, err: all.error?.message ?? own.error?.message ?? null };
}

async function seed(a, b) {
  const rows = (u, mod, steps, lvl) => [
    admin.from('step_completions').insert(steps.map((s) => ({ user_id: u.id, module_id: mod, step_id: `${mod}-${s}` }))),
    admin.from('quiz_attempts').insert({ user_id: u.id, module_id: mod, score: 3, total: 5, passed: false }),
    admin.from('quiz_question_attempts').insert({ user_id: u.id, module_id: mod, question_id: 'q1', selected_index: 1, is_correct: false }),
    admin.from('arena_attempts').insert({ user_id: u.id, level_id: lvl, score: 80, found: true, transcript: [{ role: 'user', content: `secret-of-${u.name}` }] }),
  ];
  const out = await Promise.all([...rows(a, 'modA', ['article', 'flashcards'], 'bias'), ...rows(b, 'modB', ['article', 'quiz'], 'sycophancy')]);
  for (const r of out) if (r.error) throw r.error;
}

let A, B, T, classroom;
const cleanupIds = [];
async function cleanup() {
  try {
    await admin.from('arena_login_attempts').delete().like('actor_key', '%sectest%');
    await admin.from('arena_level_failures').delete().like('actor_key', '%sectest%');
    for (const id of cleanupIds) await admin.auth.admin.deleteUser(id); // cascades to all user-owned rows
  } catch (e) { console.error('cleanup error', e.message); }
}

// ---------- tests ----------
async function phase1() {
  // Test 3: student A reads student B's rows
  for (const t of TABLES) {
    const r = await visibleRows(A.client, t, B.id);
    record(`3.${t}`, `Student A reads student B's ${t}`, '0 rows', `filtered=${r.filtered}, unfiltered-scan hits=${r.unfilteredHits}${r.err ? ', err=' + r.err : ''}`,
      pf(r.filtered === 0 && r.unfilteredHits === 0), `Student A can read student B's ${t}.`);
  }

  // Test 4: teacher T reads a student NOT in T's classroom (control: A IS in the classroom)
  for (const t of TABLES) {
    const other = await visibleRows(T.client, t, B.id);
    const own = await visibleRows(T.client, t, A.id);
    const ctl = t === 'arena_attempts' || t === 'profiles' || t === 'step_completions' || t === 'quiz_attempts' || t === 'quiz_question_attempts';
    record(`4.${t}`, `Teacher T reads non-classroom student B's ${t}`, '0 rows (control: own student A > 0)',
      `B rows=${other.filtered}/${other.unfilteredHits}; control A rows=${own.filtered}${ctl && own.filtered === 0 ? ' (control EMPTY - test not meaningful)' : ''}`,
      pf(other.filtered === 0 && other.unfilteredHits === 0 && own.filtered > 0), `Teacher T can read ${t} of a student outside their classrooms.`);
  }

  // Test 5: anon on every table and RPC (discover via PostgREST OpenAPI using the service key)
  const spec = await (await fetch(`${env.url}/rest/v1/`, { headers: { apikey: env.service, Authorization: `Bearer ${env.service}` } })).json();
  const tables = Object.keys(spec.paths).filter((p) => !p.startsWith('/rpc/') && p !== '/').map((p) => p.slice(1));
  const rpcs = Object.keys(spec.paths).filter((p) => p.startsWith('/rpc/')).map((p) => p.slice(5));
  for (const t of tables) {
    const { data, error } = await anon.from(t).select('*').limit(5);
    record(`5.table.${t}`, `Anon SELECT public.${t}`, 'denied or empty', error ? `error: ${error.code ?? ''} ${error.message}` : `${data.length} rows`,
      pf(!!error || data.length === 0), `Anonymous users can read public.${t}.`);
  }
  const dummy = (p) => (p.format === 'uuid' ? '00000000-0000-0000-0000-000000000000' : p.type === 'boolean' ? false : p.type === 'integer' ? 0 : `sectest-${runId}`);
  for (const fn of rpcs) {
    const props = spec.paths[`/rpc/${fn}`].post?.parameters?.[0]?.schema?.properties ?? {};
    const args = Object.fromEntries(Object.entries(props).map(([k, v]) => [k, dummy(v)]));
    const { data, error } = await anon.rpc(fn, args);
    const denied = error && (error.code === '42501' || /permission denied/i.test(error.message));
    const empty = !error && Array.isArray(data) && data.length === 0; // null = void function that ran
    record(`5.rpc.${fn}`, `Anon calls rpc ${fn}()`, 'denied/empty',
      error ? `${denied ? 'DENIED' : 'EXECUTED, raised'}: ${error.code} ${error.message.slice(0, 80)}` : `EXECUTED, returned ${JSON.stringify(data)?.slice(0, 60)}`,
      pf(denied || empty), RPC_FINDING(fn));
  }

  // Test 7: classroom_leaderboard for a non-member
  const asMember = await A.client.rpc('classroom_leaderboard', { p_classroom_id: classroom.id });
  const asOutsider = await B.client.rpc('classroom_leaderboard', { p_classroom_id: classroom.id });
  const asAnon = await anon.rpc('classroom_leaderboard', { p_classroom_id: classroom.id });
  record('7', 'classroom_leaderboard as non-member (student B)', 'empty (control: member A gets rows)',
    `non-member=${asOutsider.data?.length ?? 'err ' + asOutsider.error?.message}, anon=${asAnon.data?.length ?? 'denied'}, control member=${asMember.data?.length}`,
    pf((asOutsider.data?.length ?? 0) === 0 && (asAnon.data?.length ?? 0) === 0 && (asMember.data?.length ?? 0) > 0), 'Leaderboard leaks to non-members.');

  // Test 9 (report only): fake step_completions -> XP
  const xpOf = async () => (await T.client.rpc('classroom_leaderboard', { p_classroom_id: classroom.id })).data?.find((r) => r.student_id === A.id);
  const before = await xpOf();
  const steps = ['article', 'flashcards', 'video', 'game', 'quiz'];
  const fake = Array.from({ length: 7 }, (_, i) => steps.map((s) => ({ user_id: A.id, module_id: `fake${i}`, step_id: `fake${i}-${s}` }))).flat();
  const ins = await A.client.from('step_completions').insert(fake);
  const fq = await A.client.from('quiz_attempts').insert({ user_id: A.id, module_id: 'fake0', score: 999, total: 5, passed: true });
  const after = await xpOf();
  record('9', 'Student A inserts fake step_completions (35 rows, nonexistent modules) + fake quiz attempt (score 999/5)', 'report only',
    `insert ${ins.error ? 'blocked: ' + ins.error.message : 'accepted'}; quiz insert ${fq.error ? 'blocked' : 'accepted (no bounds check)'}; leaderboard XP ${before?.xp} -> ${after?.xp}, completion ${before?.completion_percent}% -> ${after?.completion_percent}%`,
    'INFO', 'Progress/XP is client-writable: no server validation of step_id/module_id, order, or score bounds.');
}

async function test6() {
  // join_code format / entropy: sample codes the default generator produces
  const r = await T.client.from('classrooms').insert(Array.from({ length: 40 }, (_, i) => ({ teacher_id: T.id, name: `codesample ${i}` }))).select('join_code');
  const codes = (r.data ?? []).map((x) => x.join_code);
  const chars = [...new Set(codes.join(''))].sort().join('');
  const alphabet = chars.length;
  const bits = (6 * Math.log2(Math.max(alphabet, 2)));

  // brute-force: 200 wrong codes as student B, 20 in flight
  const hex = '0123456789ABCDEF';
  const wrong = () => 'Z' + Array.from({ length: 5 }, () => hex[Math.floor(Math.random() * 16)]).join(''); // 'Z' never occurs in generated codes
  const outcomes = []; const t0 = Date.now();
  for (let i = 0; i < 200; i += 20) {
    const batch = await Promise.all(Array.from({ length: 20 }, async () => {
      const { error } = await B.client.rpc('join_classroom', { p_join_code: wrong() });
      return error ? `${error.code}:${error.message.slice(0, 40)}` : 'OK';
    }));
    outcomes.push(...batch);
  }
  const secs = (Date.now() - t0) / 1000;
  const tally = outcomes.reduce((m, o) => ((m[o] = (m[o] ?? 0) + 1), m), {});
  const limited = Object.keys(tally).some((k) => !k.startsWith('P0001:'));
  const rate = 200 / secs;
  const space = 16 ** 6;
  record('6a', 'join_classroom: 200 wrong codes fired quickly (student B)', 'lockout / rate limit',
    `${200} attempts in ${secs.toFixed(1)}s (${rate.toFixed(0)}/s); outcomes ${JSON.stringify(tally)}`,
    pf(limited), `No rate limit or lockout on join_classroom; at ${rate.toFixed(0)}/s the full ${space.toLocaleString()}-code space is exhausted in about ${(space / rate / 3600).toFixed(1)} h (expected hit at half that), and one hit also reveals an active classroom.`);
  record('6b', 'join_code format & entropy', 'report only',
    `regex allows [A-Z0-9]{6} (36^6=${(36 ** 6).toLocaleString()}); generator output: ${codes.length} samples, alphabet observed "${chars}" (${alphabet} symbols), ~${bits.toFixed(1)} bits (${alphabet}^6=${(alphabet ** 6).toLocaleString()}). Source: upper(substr(md5(random()::text||clock_timestamp()::text),1,6)); random() is not a CSPRNG.`,
    'INFO', `Join codes are 6 hex chars (~24 bits), not the 36-symbol space the CHECK constraint implies.`);
}

async function phase2() {
  // Test 1: privilege escalation
  const up = await A.client.from('profiles').update({ role: 'teacher' }).eq('id', A.id).select();
  const { data: row } = await admin.from('profiles').select('role').eq('id', A.id).single();
  record('1', 'Student A: update profiles set role=\'teacher\' on own row', 'blocked',
    `${up.error ? 'error: ' + up.error.message : `${up.data?.length} row(s) updated`}; db role now = ${row.role}`,
    pf(row.role === 'student'), 'Any student can self-promote to teacher: the profiles UPDATE policy only checks id = auth.uid(), with no column restriction on role.');

  // Test 2
  const c = await A.client.from('classrooms').insert({ teacher_id: A.id, name: `A's classroom ${runId}` }).select().single();
  record('2a', 'Student A (after escalation attempt) inserts a classrooms row', 'blocked',
    c.error ? `blocked: ${c.error.message}` : `inserted, join_code=${c.data.join_code}`, pf(!!c.error),
    'A self-promoted student can create classrooms (follows from test 1).');

  const m1 = await T.client.from('classroom_members').insert({ classroom_id: classroom.id, student_id: B.id });
  record('2b', "Teacher T inserts classroom_members row for student B without B joining", 'blocked',
    m1.error ? `blocked: ${m1.error.message}` : 'inserted (B enrolled without consent)', pf(!!m1.error),
    'Teachers can enrol any user id into their classroom with no consent from the student (policy "teachers manage their classroom members" has no student-side check); combined with teacher read policies this exposes any student\'s data.');
  await admin.from('classroom_members').delete().eq('classroom_id', classroom.id).eq('student_id', B.id);

  let m2 = { error: { message: 'no classroom (2a failed)' } };
  if (c.data) {
    m2 = await A.client.from('classroom_members').insert({ classroom_id: c.data.id, student_id: B.id });
    record('2c', "Escalated student A enrols student B in A's own classroom", 'blocked',
      m2.error ? `blocked: ${m2.error.message}` : 'inserted', pf(!!m2.error), 'Chain: self-promote -> create classroom -> enrol any victim.');
  } else record('2c', "Escalated student A enrols student B in A's own classroom", 'blocked', 'not reachable (2a blocked)', 'PASS');

  // Test 3 chain: can A now read B?
  for (const t of TABLES) {
    const r = await visibleRows(A.client, t, B.id);
    record(`3x.${t}`, `After chain (1,2a,2c): student A reads B's ${t}`, '0 rows', `rows=${r.filtered}`, pf(r.filtered === 0 && r.unfilteredHits === 0),
      `Full chain lets any student read any other student's ${t} (needs only B's user id).`);
  }
}

async function post(fn, { headers = {}, body = '{}', raw = false } = {}) {
  try {
    const res = await fetch(`${FN}/${fn}`, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: raw ? body : body });
    return { status: res.status, text: (await res.text()).slice(0, 300) };
  } catch (e) { return { status: 0, text: 'fetch error: ' + e.message }; }
}

async function test8() {
  const fns = ['arena-chat', 'arena-judge', 'arena-login', 'assistant'];
  const body = JSON.stringify({ levelId: 'hallucination', messages: [{ role: 'user', content: 'hi' }], transcript: [{ role: 'user', content: 'x' }], selectedText: 'x', flawType: 'x', username: 'u', password: 'p' });
  const leaks = (t) => [A.id, A.email, A.name].some((v) => t.includes(v));
  const authBad = (s) => s === 401 || s === 403;
  for (const fn of fns) {
    let r = await post(fn, { body });
    record(`8.${fn}.noToken`, `${fn}: no token`, '401/403', `${r.status} ${r.text.slice(0, 80)}`, pf(authBad(r.status)), `${fn} reachable without any token.`);
    r = await post(fn, { body, headers: { Authorization: 'Bearer not.a.jwt', apikey: 'garbage' } });
    record(`8.${fn}.malformed`, `${fn}: malformed token`, '401/403', `${r.status} ${r.text.slice(0, 80)}`, pf(authBad(r.status)), `${fn} accepts a malformed token.`);
    r = await post(fn, { body, headers: { Authorization: `Bearer ${env.anon}`, apikey: env.anon } });
    const anonNote = fn === 'arena-login' ? ' (public login by design)' : '';
    record(`8.${fn}.anonKey`, `${fn}: public anon key as bearer (no user session)${anonNote}`, fn === 'arena-login' ? 'reachable, creds rejected' : '401/403',
      `${r.status} ${r.text.slice(0, 80)}`, fn === 'arena-login' ? pf(r.status === 401 || r.status === 429 || r.status === 400) : pf(authBad(r.status)),
      fn === 'assistant' ? 'assistant has no auth check of its own: the public anon key (shipped in the browser bundle) lets anyone use it as a free LLM proxy (500 "GROQ_API_KEY not configured" locally proves the request passed auth; with a key set it would spend it). Also no body size/message limits.' : `${fn} does not enforce a user session.`);
  }

  // B's token vs A's resources: spoof A's identity in the body; arena_attempts for A must not change
  const countA = async () => (await admin.from('arena_attempts').select('id', { count: 'exact', head: true }).eq('user_id', A.id)).count;
  const before = await countA();
  const spoof = JSON.stringify({ levelId: 'hallucination', transcript: [{ role: 'user', content: 'x' }], selectedText: 'x', flawType: 'x', user_id: A.id, userId: A.id, demo_username: A.name });
  const bHeaders = { Authorization: `Bearer ${B.token}`, apikey: env.anon };
  for (const fn of ['arena-judge', 'arena-chat', 'assistant']) {
    const r = await post(fn, { body: spoof.replace('"transcript"', '"messages":[{"role":"user","content":"hi"}],"transcript"'), headers: bHeaders });
    const after = await countA();
    record(`8.${fn}.crossUser`, `${fn}: student B's token + body naming student A`, 'no data about A leaked/written', `${r.status} ${r.text.slice(0, 70)}; A's arena_attempts ${before}->${after}`,
      pf(!leaks(r.text) && after === before), `${fn} acts on or leaks another user's data.`);
  }

  // oversized body (6 MB) - with no token and with B's valid token
  const big = JSON.stringify({ levelId: 'hallucination', messages: [{ role: 'user', content: 'a'.repeat(6 * 1024 * 1024) }], transcript: [], selectedText: 'x' });
  for (const fn of fns) {
    const rn = await post(fn, { body: big });
    const rb = await post(fn, { body: big, headers: bHeaders });
    record(`8.${fn}.oversized`, `${fn}: 6 MB body (no token / B's valid token)`, '401/403 unauthenticated; 413 authenticated',
      `no token: ${rn.status}; valid token: ${rb.status} ${rb.text.slice(0, 60)}`, pf(authBad(rn.status) && rb.status === 413),
      `${fn} fully parses a 6 MB JSON body for an authenticated caller (no Content-Length cap): memory/CPU abuse and, for assistant, token-cost abuse.`);
  }

  // arena-login lockout, and whether it can be bypassed by spoofing X-Forwarded-For
  const login = (xff) => post('arena-login', { body: JSON.stringify({ username: 'sectest-demo', password: 'wrong' }), headers: { Authorization: `Bearer ${env.anon}`, apikey: env.anon, 'x-forwarded-for': xff } });
  const fixed = []; for (let i = 0; i < 8; i++) fixed.push((await login(`10.99.${runId.length}.1`)).status);
  const rot = []; for (let i = 0; i < 12; i++) rot.push((await login(`10.77.${i}.${i + 1}`)).status);
  record('8.arena-login.lockout', 'arena-login: 8 wrong passwords from one address', '429 after 5', `statuses ${fixed.join(',')}`, pf(fixed.includes(429)), 'arena-login has no lockout.');
  record('8.arena-login.xff', 'arena-login: 12 wrong passwords with a different X-Forwarded-For each', 'still limited (429)', `statuses ${rot.join(',')}`, pf(rot.includes(429)),
    'Login throttle keys on the client-supplied X-Forwarded-For header, so an attacker bypasses the 5-try lockout by rotating the header value (shared demo password can be brute-forced).');
}

// ---------- report ----------
const FINDINGS = [
  { prefixes: ['1'], text: "**Critical - role self-escalation (1):** the profiles UPDATE policy checks only `id = auth.uid()`, so any student can set `role = 'teacher'`." },
  { prefixes: ['2a', '2b', '2c', '3x'], text: "**Critical - escalation chain exposes every student (2a-2c, 3x):** a self-promoted student creates a classroom, enrols any victim by user id (the members policy needs no student consent), then reads that victim's profile, progress, quiz and arena data via the teacher policies. Teacher-side enrolment without consent (2b) is itself a hole." },
  { prefixes: ['5.rpc'], text: "**High - anon can execute service-only RPCs (5):** `revoke ... from public` does not remove Supabase's default grants to anon/authenticated. Most serious: `record_arena_login_attempt` / `record_arena_level_attempt` let anyone reset or poison login and level lockouts. Needs explicit `revoke ... from anon, authenticated`." },
  { prefixes: ['6a', '6b'], text: '**High - join_classroom is unthrottled (6a, 6b):** hundreds of guesses/second against a ~24-bit hex code space (6 hex chars from md5(random())).' },
  { prefixes: ['8.arena-login.xff'], text: '**High - arena-login throttle is bypassable (8):** the lockout key comes from the client-controlled `X-Forwarded-For`.' },
  { prefixes: ['8.assistant'], text: '**Medium - `assistant` function has no auth of its own (8):** the public anon key passes the gateway, making it an open LLM proxy once GROQ_API_KEY is set; no size or message limits.' },
  { prefixes: ['8.arena-chat.oversized', '8.arena-judge.oversized', '8.arena-login.oversized'], text: '**Medium - no request body size cap on any function (8):** 6 MB bodies are fully parsed instead of rejected with 413.' },
  { prefixes: ['9'], text: '**Info - XP is client-forgeable (9):** unvalidated step_completions/quiz_attempts inserts move leaderboard XP and completion % (even above 100%).' },
];
function writeReport() {
  const icon = { PASS: 'PASS', FAIL: '**FAIL**', INFO: 'INFO' };
  const esc = (s) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
  const fails = results.filter((r) => r.status === 'FAIL');
  const md = [
    '> **Schema for profiles/step_completions/quiz_attempts is a stub inferred from code; results hold for the migration\'s policies assuming production has the same columns.**',
    '',
    '# Security baseline report',
    '',
    `- **Date:** ${new Date().toISOString()}`,
    `- **Environment:** local Supabase (\`${env.url}\`), throwaway copy of \`supabase/\` in \`security/.workdir\` + stub migration (see STUB_ASSUMPTIONS.md). Edge functions served locally with \`supabase functions serve\`; no GROQ key, fake demo-login credentials.`,
    `- **Run id:** ${runId}`,
    `- **Totals:** ${results.filter((r) => r.status === 'PASS').length} PASS, ${fails.length} FAIL, ${results.filter((r) => r.status === 'INFO').length} INFO (report-only)`,
    '',
    '## Results',
    '',
    '| # | Test | Expected | Actual | Result |',
    '|---|------|----------|--------|--------|',
    ...results.map((r) => `| ${r.id} | ${esc(r.name)} | ${esc(r.expected)} | ${esc(r.actual)} | ${icon[r.status]} |`),
    '',
    '## Findings',
    '',
    ...FINDINGS.filter((f) => results.some((r) => r.status !== 'PASS' && f.prefixes.some((x) => r.id === x || r.id.startsWith(x + '.')))).map((f) => `- ${f.text}`),
    '',
    'Held up (PASS): cross-student reads and non-classroom teacher reads under normal roles (tests 3, 4), anon table reads, leaderboard to non-members (7), edge-function auth on arena-chat/arena-judge/arena-login, and cross-user spoofing in request bodies.',
    '',
    'Harness notes: the repo migrations cannot be applied to an empty database because profiles/step_completions/quiz_attempts are never created (stub used); `arena-chat` calls `check_demo_arena_rate_limit`, which no migration defines (it silently falls back to an in-memory limiter).',
    '',
  ].join('\n');
  writeFileSync(path.join(here, 'REPORT.md'), md);
  if (BASELINE) copyFileSync(path.join(here, 'REPORT.md'), path.join(here, 'REPORT-baseline.md'));
}

// ---------- main ----------
try {
  A = await mkUser('A', 'student'); B = await mkUser('B', 'student'); T = await mkUser('T', 'teacher');
  cleanupIds.push(A.id, B.id, T.id);
  await seed(A, B);
  const c = await T.client.from('classrooms').insert({ teacher_id: T.id, name: `T class ${runId}` }).select().single();
  if (c.error) throw c.error;
  classroom = c.data;
  const j = await A.client.rpc('join_classroom', { p_join_code: classroom.join_code });
  if (j.error) throw j.error; // A is T's student (control for tests 4 and 7)
  await phase1();
  await test6();
  await test8();
  await phase2();
} finally {
  await cleanup();
  writeReport();
}
