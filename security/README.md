# Security attack tests (local only)

Proves which access-control holes exist today. It never touches a hosted project: the runner refuses any URL that is
not `localhost` / `127.0.0.1`, and nothing here uses `supabase link` or `supabase db push`.

Read `STUB_ASSUMPTIONS.md` first: `profiles`, `step_completions` and `quiz_attempts` are stubs (the repo has no migration for them).

## Run

Requires Docker, the Supabase CLI and Node 20+. From the repo root (`npm install` already done; this adds no dependencies):

```bash
node security/setup.mjs                                   # copy supabase/ -> security/.workdir + stub migration
cd security/.workdir && supabase start --workdir .        # local stack (on an existing volume use `supabase db reset --local --workdir .` to re-apply migrations)
supabase functions serve --workdir . --env-file fn.env &  # edge functions (leave running)
cd ../..
node security/run.mjs              # writes security/REPORT.md
node security/run.mjs --baseline   # also copies it to security/REPORT-baseline.md (frozen pre-fix run; don't re-run)
node security/run.mjs --after      # copies to security/REPORT-after.md with a baseline-vs-now table
cd security/.workdir && supabase stop --workdir .
```

URL and keys come from `supabase status`. The script creates throwaway users (student A, student B, teacher T) through the admin API,
and deletes them at the end. Results are PASS / FAIL / INFO (report-only: tests 6b and 9).
After you fix something, re-run `node security/run.mjs` and diff `REPORT.md` against `REPORT-baseline.md`.

`.workdir` is gitignored. No GROQ key is set, so function calls that pass auth stop at "not configured" (503/500); that still shows whether auth was enforced.

`setup.mjs` copies every file in `supabase/migrations` (including `202610210001_security_hardening.sql`) and `supabase/functions`, so re-run it after changing either, then `supabase db reset --local --workdir .`.
The suite targets the hardened schema (it inserts `profiles.teacher_verified`); `REPORT-baseline.md` is the frozen run against the pre-hardening code.

## Verifying a teacher

Teacher powers need `role = 'teacher'` **and** `teacher_verified = true`, and clients cannot change either column
(trigger `profiles_guard_privileges`). In the UI a user picks "Request teacher access", which only sets `teacher_requested = true`.
After checking the person, an administrator runs this as `postgres` (SQL editor) or with the service-role key:

```sql
update public.profiles
   set role = 'teacher', teacher_verified = true, teacher_requested = false
 where id = '<auth user uuid>';
-- pending requests:  select id, display_name from public.profiles where teacher_requested and not teacher_verified;
```

## Which client-IP header arena-login trusts

`cf-connecting-ip` (set by Cloudflare in front of hosted Edge Functions, overwriting client values), else the **last** `x-forwarded-for` entry
(appended by the nearest proxy; the first entry is client-controlled and is ignored). Because the IP can still be shared or unknown, the
real defence is a global lock per username (5 failures / 15 min); every non-matching username shares one bucket. Trade-off: someone can lock the
shared demo username for 15 minutes with 5 bad guesses.
