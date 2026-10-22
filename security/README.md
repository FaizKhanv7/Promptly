# Security attack tests (local only)

Proves which access-control holes exist today. It never touches a hosted project: the runner refuses any URL that is
not `localhost` / `127.0.0.1`, and nothing here uses `supabase link` or `supabase db push`.

Read `STUB_ASSUMPTIONS.md` first: `profiles`, `step_completions` and `quiz_attempts` are stubs (the repo has no migration for them).

## Run

Requires Docker, the Supabase CLI and Node 20+. From the repo root (`npm install` already done; this adds no dependencies):

```bash
node security/setup.mjs                                   # copy supabase/ -> security/.workdir + stub migration
cd security/.workdir && supabase start --workdir .        # local stack; applies all migrations
supabase functions serve --workdir . --env-file fn.env &  # edge functions (leave running)
cd ../..
node security/run.mjs              # writes security/REPORT.md
node security/run.mjs --baseline   # also copies it to security/REPORT-baseline.md
cd security/.workdir && supabase stop --workdir .
```

URL and keys come from `supabase status`. The script creates throwaway users (student A, student B, teacher T) through the admin API,
and deletes them at the end. Results are PASS / FAIL / INFO (report-only: tests 6b and 9).
After you fix something, re-run `node security/run.mjs` and diff `REPORT.md` against `REPORT-baseline.md`.

`.workdir` is gitignored. No GROQ key is set, so function calls that pass auth stop at "not configured" (503/500); that still shows whether auth was enforced.
