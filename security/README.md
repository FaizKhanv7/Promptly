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

## Security headers and the CSP (vercel.json)

`vercel.json` sends HSTS, `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, and a
**`Content-Security-Policy-Report-Only`** policy (which includes `frame-ancestors 'none'`; browsers ignore `frame-ancestors` in a report-only
policy, so `X-Frame-Options` carries clickjacking protection until you enforce). The old inline theme script now lives in `public/theme-init.js`,
so `script-src` needs no inline allowance. Origins allowed: `*.supabase.co` (https + wss), Google Fonts (`fonts.googleapis.com`, `fonts.gstatic.com`),
`db.onlinewebfonts.com` (third-party CSS/fonts), and the video iframe hosts (YouTube, YouTube-nocookie, Vimeo). The lesson videos in the repo are local files; remove the `frame-src` hosts you don't use.

**Flip to enforcing** once the browser console (DevTools → Console, filter "Content Security Policy") shows no violations on a full click-through
of the production site (home, modules, a lesson of each step type, arena, /pro, /teacher, login, 3D/TensorFlow pages):
1. In `vercel.json` rename the header key `Content-Security-Policy-Report-Only` to `Content-Security-Policy`.
2. Redeploy and re-check the console. If something legitimate breaks, add its origin to the matching directive (or revert step 1).
3. Optional: replace `https://*.supabase.co` with your exact project host, and add `report-uri`/`report-to` to collect violations from real users while still in report-only mode.
`'unsafe-inline'` remains in `style-src` (inline styles from Tailwind/animation libraries); removing it needs a nonce-based setup. Self-hosting the two font providers would let you drop them from the policy.

## CORS for the edge functions

Browsers are allowed to call the functions only from origins listed in the `ALLOWED_ORIGINS` secret (comma-separated, exact match, e.g.
`https://promptly.example,https://promptly-git-main.vercel.app`). When it is unset only `localhost`/`127.0.0.1` dev ports (5173, 4173, 3000) are allowed.
`setup.mjs` writes `ALLOWED_ORIGINS=https://allowed.example.test` into the local `fn.env` so the suite can check allowed vs. other origins.
The local gateway (Kong) overrides CORS headers, so the CORS checks run `curl` from a throwaway `curlimages/curl` container straight against the edge runtime
(`supabase_edge_runtime_<project_id>:8081`) over the Supabase docker network; Docker must be able to pull that image the first time.

## Assistant guardrails and the mocked-model tests

The `assistant` function layers cheap, local checks (all in `supabase/functions/_shared/guard.ts`, no extra model call, so no added cost or latency):
role whitelist (`user`/`assistant` only) and the conversation must end with a user turn (blocks prefill); length caps; context fields
(`moduleTitle`, `sectionHeading`) are stripped of control characters, capped at 80 characters, dropped if they read like an instruction, and
JSON-encoded into the prompt as labelled untrusted data; obvious instruction-extraction and finished-homework requests get a fixed reply without
calling the model; the model's reply is replaced if it reproduces 9 consecutive words of the system prompt. There is **no moderation model call**, so
nothing can time out or fail open; if the main model call errors the user gets a generic 502 (the 20 s timeout and 500 handling are covered by test M6 for the error case only).
Known limits: the pattern lists catch obvious phrasings only; the output filter is verbatim, so a paraphrased leak passes (suite row M2c reports this).

`GROQ_BASE_URL` (default `https://api.groq.com/openai/v1`) is read by `assistant`, `arena-chat` and `arena-judge`. `setup.mjs` writes a fake `GROQ_API_KEY`
and points `GROQ_BASE_URL` at `http://host.docker.internal:54990/openai/v1`; `run.mjs` starts a fake Groq server there that records what the functions send
and answers from simple rules (including a deliberately "leaky" model). Rows tagged **[mocked model]** (M0-M6) therefore test the function's guardrails and prompt
construction. They do **not** show how a real model resists jailbreaks. On Windows, allow `node` through the firewall if the container cannot reach the fake server.
