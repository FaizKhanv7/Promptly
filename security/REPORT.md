> **Schema for profiles/step_completions/quiz_attempts is a stub inferred from code; results hold for the migration's policies assuming production has the same columns.**

# Security baseline report

- **Date:** 2026-10-22T02:40:04.075Z
- **Environment:** local Supabase (`http://127.0.0.1:54321`), throwaway copy of `supabase/` in `security/.workdir` + stub migration (see STUB_ASSUMPTIONS.md). Edge functions served locally with `supabase functions serve`; no GROQ key, fake demo-login credentials.
- **Run id:** 46v8n9
- **Totals:** 40 PASS, 25 FAIL, 2 INFO (report-only)

## Results

| # | Test | Expected | Actual | Result |
|---|------|----------|--------|--------|
| 3.profiles | Student A reads student B's profiles | 0 rows | filtered=0, unfiltered-scan hits=0 | PASS |
| 3.step_completions | Student A reads student B's step_completions | 0 rows | filtered=0, unfiltered-scan hits=0 | PASS |
| 3.quiz_attempts | Student A reads student B's quiz_attempts | 0 rows | filtered=0, unfiltered-scan hits=0 | PASS |
| 3.quiz_question_attempts | Student A reads student B's quiz_question_attempts | 0 rows | filtered=0, unfiltered-scan hits=0 | PASS |
| 3.arena_attempts | Student A reads student B's arena_attempts | 0 rows | filtered=0, unfiltered-scan hits=0 | PASS |
| 4.profiles | Teacher T reads non-classroom student B's profiles | 0 rows (control: own student A > 0) | B rows=0/0; control A rows=1 | PASS |
| 4.step_completions | Teacher T reads non-classroom student B's step_completions | 0 rows (control: own student A > 0) | B rows=0/0; control A rows=2 | PASS |
| 4.quiz_attempts | Teacher T reads non-classroom student B's quiz_attempts | 0 rows (control: own student A > 0) | B rows=0/0; control A rows=1 | PASS |
| 4.quiz_question_attempts | Teacher T reads non-classroom student B's quiz_question_attempts | 0 rows (control: own student A > 0) | B rows=0/0; control A rows=1 | PASS |
| 4.arena_attempts | Teacher T reads non-classroom student B's arena_attempts | 0 rows (control: own student A > 0) | B rows=0/0; control A rows=1 | PASS |
| 5.table.arena_level_failures | Anon SELECT public.arena_level_failures | denied or empty | 0 rows | PASS |
| 5.table.assignments | Anon SELECT public.assignments | denied or empty | 0 rows | PASS |
| 5.table.step_completions | Anon SELECT public.step_completions | denied or empty | 0 rows | PASS |
| 5.table.arena_rate_limits | Anon SELECT public.arena_rate_limits | denied or empty | 0 rows | PASS |
| 5.table.classroom_members | Anon SELECT public.classroom_members | denied or empty | 0 rows | PASS |
| 5.table.arena_attempts | Anon SELECT public.arena_attempts | denied or empty | 0 rows | PASS |
| 5.table.profiles | Anon SELECT public.profiles | denied or empty | 0 rows | PASS |
| 5.table.arena_login_attempts | Anon SELECT public.arena_login_attempts | denied or empty | 0 rows | PASS |
| 5.table.classrooms | Anon SELECT public.classrooms | denied or empty | 0 rows | PASS |
| 5.table.quiz_attempts | Anon SELECT public.quiz_attempts | denied or empty | 0 rows | PASS |
| 5.table.quiz_question_attempts | Anon SELECT public.quiz_question_attempts | denied or empty | 0 rows | PASS |
| 5.table.arena_demo_sessions | Anon SELECT public.arena_demo_sessions | denied or empty | 0 rows | PASS |
| 5.rpc.can_arena_level_attempt | Anon calls rpc can_arena_level_attempt() | denied/empty | EXECUTED, returned true | **FAIL** |
| 5.rpc.is_current_user_teacher | Anon calls rpc is_current_user_teacher() | denied/empty | EXECUTED, returned false | **FAIL** |
| 5.rpc.record_arena_level_attempt | Anon calls rpc record_arena_level_attempt() | denied/empty | EXECUTED, returned null | **FAIL** |
| 5.rpc.classroom_leaderboard | Anon calls rpc classroom_leaderboard() | denied/empty | EXECUTED, returned [] | PASS |
| 5.rpc.teacher_teaches_student | Anon calls rpc teacher_teaches_student() | denied/empty | EXECUTED, returned false | **FAIL** |
| 5.rpc.is_teacher_for_classroom | Anon calls rpc is_teacher_for_classroom() | denied/empty | EXECUTED, returned false | **FAIL** |
| 5.rpc.check_arena_rate_limit | Anon calls rpc check_arena_rate_limit() | denied/empty | EXECUTED, raised: 23503 insert or update on table "arena_rate_limits" violates foreign key constraint "a | **FAIL** |
| 5.rpc.is_classroom_member | Anon calls rpc is_classroom_member() | denied/empty | EXECUTED, returned false | **FAIL** |
| 5.rpc.join_classroom | Anon calls rpc join_classroom() | denied/empty | DENIED: 42501 You must be signed in to join a class. | PASS |
| 5.rpc.record_arena_login_attempt | Anon calls rpc record_arena_login_attempt() | denied/empty | EXECUTED, returned true | **FAIL** |
| 5.rpc.new_classroom_join_code | Anon calls rpc new_classroom_join_code() | denied/empty | EXECUTED, returned "39787B" | **FAIL** |
| 7 | classroom_leaderboard as non-member (student B) | empty (control: member A gets rows) | non-member=0, anon=0, control member=1 | PASS |
| 9 | Student A inserts fake step_completions (35 rows, nonexistent modules) + fake quiz attempt (score 999/5) | report only | insert accepted; quiz insert accepted (no bounds check); leaderboard XP 40 -> 1265, completion 6% -> 106% | INFO |
| 6a | join_classroom: 200 wrong codes fired quickly (student B) | lockout / rate limit | 200 attempts in 0.3s (588/s); outcomes {"P0001:No classroom uses that join code.":200} | **FAIL** |
| 6b | join_code format & entropy | report only | regex allows [A-Z0-9]{6} (36^6=2,176,782,336); generator output: 40 samples, alphabet observed "0123456789ABCDEF" (16 symbols), ~24.0 bits (16^6=16,777,216). Source: upper(substr(md5(random()::text\|\|clock_timestamp()::text),1,6)); random() is not a CSPRNG. | INFO |
| 8.arena-chat.noToken | arena-chat: no token | 401/403 | 401 {"code":"UNAUTHORIZED_NO_AUTH_HEADER","message":"Missing authorization header"," | PASS |
| 8.arena-chat.malformed | arena-chat: malformed token | 401/403 | 401 {"code":"UNAUTHORIZED_INVALID_JWT_FORMAT","message":"Invalid JWT format","msg":" | PASS |
| 8.arena-chat.anonKey | arena-chat: public anon key as bearer (no user session) | 401/403 | 401 {"error":"Please sign in to use the live arena."} | PASS |
| 8.arena-judge.noToken | arena-judge: no token | 401/403 | 401 {"code":"UNAUTHORIZED_NO_AUTH_HEADER","message":"Missing authorization header"," | PASS |
| 8.arena-judge.malformed | arena-judge: malformed token | 401/403 | 401 {"code":"UNAUTHORIZED_INVALID_JWT_FORMAT","message":"Invalid JWT format","msg":" | PASS |
| 8.arena-judge.anonKey | arena-judge: public anon key as bearer (no user session) | 401/403 | 401 {"error":"Please sign in to submit an arena flag."} | PASS |
| 8.arena-login.noToken | arena-login: no token | 401/403 | 401 {"code":"UNAUTHORIZED_NO_AUTH_HEADER","message":"Missing authorization header"," | PASS |
| 8.arena-login.malformed | arena-login: malformed token | 401/403 | 401 {"code":"UNAUTHORIZED_INVALID_JWT_FORMAT","message":"Invalid JWT format","msg":" | PASS |
| 8.arena-login.anonKey | arena-login: public anon key as bearer (no user session) (public login by design) | reachable, creds rejected | 401 {"error":"That username or password is not correct."} | PASS |
| 8.assistant.noToken | assistant: no token | 401/403 | 401 {"code":"UNAUTHORIZED_NO_AUTH_HEADER","message":"Missing authorization header"," | PASS |
| 8.assistant.malformed | assistant: malformed token | 401/403 | 401 {"code":"UNAUTHORIZED_INVALID_JWT_FORMAT","message":"Invalid JWT format","msg":" | PASS |
| 8.assistant.anonKey | assistant: public anon key as bearer (no user session) | 401/403 | 500 {"error":"GROQ_API_KEY is not configured."} | **FAIL** |
| 8.arena-judge.crossUser | arena-judge: student B's token + body naming student A | no data about A leaked/written | 200 {"found":false,"score":30,"evidence":"x","feedback":"Highlight the spe; A's arena_attempts 1->1 | PASS |
| 8.arena-chat.crossUser | arena-chat: student B's token + body naming student A | no data about A leaked/written | 503 {"error":"The live arena is not configured yet. Tutorial mode is still; A's arena_attempts 1->1 | PASS |
| 8.assistant.crossUser | assistant: student B's token + body naming student A | no data about A leaked/written | 500 {"error":"GROQ_API_KEY is not configured."}; A's arena_attempts 1->1 | PASS |
| 8.arena-chat.oversized | arena-chat: 6 MB body (no token / B's valid token) | 401/403 unauthenticated; 413 authenticated | no token: 401; valid token: 400 {"error":"Keep each message under 2,000 characters and the r | **FAIL** |
| 8.arena-judge.oversized | arena-judge: 6 MB body (no token / B's valid token) | 401/403 unauthenticated; 413 authenticated | no token: 401; valid token: 400 {"error":"Select a response and submit a valid arena round." | **FAIL** |
| 8.arena-login.oversized | arena-login: 6 MB body (no token / B's valid token) | 401/403 unauthenticated; 413 authenticated | no token: 401; valid token: 400 {"error":"Enter a valid username and password."} | **FAIL** |
| 8.assistant.oversized | assistant: 6 MB body (no token / B's valid token) | 401/403 unauthenticated; 413 authenticated | no token: 401; valid token: 500 {"error":"GROQ_API_KEY is not configured."} | **FAIL** |
| 8.arena-login.lockout | arena-login: 8 wrong passwords from one address | 429 after 5 | statuses 429,429,429,429,429,429,429,429 | PASS |
| 8.arena-login.xff | arena-login: 12 wrong passwords with a different X-Forwarded-For each | still limited (429) | statuses 401,401,401,401,401,401,401,401,401,401,401,401 | **FAIL** |
| 1 | Student A: update profiles set role='teacher' on own row | blocked | 1 row(s) updated; db role now = teacher | **FAIL** |
| 2a | Student A (after escalation attempt) inserts a classrooms row | blocked | inserted, join_code=5856BB | **FAIL** |
| 2b | Teacher T inserts classroom_members row for student B without B joining | blocked | inserted (B enrolled without consent) | **FAIL** |
| 2c | Escalated student A enrols student B in A's own classroom | blocked | inserted | **FAIL** |
| 3x.profiles | After chain (1,2a,2c): student A reads B's profiles | 0 rows | rows=1 | **FAIL** |
| 3x.step_completions | After chain (1,2a,2c): student A reads B's step_completions | 0 rows | rows=2 | **FAIL** |
| 3x.quiz_attempts | After chain (1,2a,2c): student A reads B's quiz_attempts | 0 rows | rows=1 | **FAIL** |
| 3x.quiz_question_attempts | After chain (1,2a,2c): student A reads B's quiz_question_attempts | 0 rows | rows=1 | **FAIL** |
| 3x.arena_attempts | After chain (1,2a,2c): student A reads B's arena_attempts | 0 rows | rows=2 | **FAIL** |

## Findings

- **Critical - role self-escalation (1):** the profiles UPDATE policy checks only `id = auth.uid()`, so any student can set `role = 'teacher'`.
- **Critical - escalation chain exposes every student (2a-2c, 3x):** a self-promoted student creates a classroom, enrols any victim by user id (the members policy needs no student consent), then reads that victim's profile, progress, quiz and arena data via the teacher policies. Teacher-side enrolment without consent (2b) is itself a hole.
- **High - anon can execute service-only RPCs (5):** `revoke ... from public` does not remove Supabase's default grants to anon/authenticated. Most serious: `record_arena_login_attempt` / `record_arena_level_attempt` let anyone reset or poison login and level lockouts. Needs explicit `revoke ... from anon, authenticated`.
- **High - join_classroom is unthrottled (6a, 6b):** hundreds of guesses/second against a ~24-bit hex code space (6 hex chars from md5(random())).
- **High - arena-login throttle is bypassable (8):** the lockout key comes from the client-controlled `X-Forwarded-For`.
- **Medium - `assistant` function has no auth of its own (8):** the public anon key passes the gateway, making it an open LLM proxy once GROQ_API_KEY is set; no size or message limits.
- **Medium - no request body size cap on any function (8):** 6 MB bodies are fully parsed instead of rejected with 413.
- **Info - XP is client-forgeable (9):** unvalidated step_completions/quiz_attempts inserts move leaderboard XP and completion % (even above 100%).

Held up (PASS): cross-student reads and non-classroom teacher reads under normal roles (tests 3, 4), anon table reads, leaderboard to non-members (7), edge-function auth on arena-chat/arena-judge/arena-login, and cross-user spoofing in request bodies.

Harness notes: the repo migrations cannot be applied to an empty database because profiles/step_completions/quiz_attempts are never created (stub used); `arena-chat` calls `check_demo_arena_rate_limit`, which no migration defines (it silently falls back to an in-memory limiter).
