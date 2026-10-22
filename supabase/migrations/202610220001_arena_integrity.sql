-- Arena integrity (security/AUDIT.md #5). arena_attempts is written only by the arena-judge edge
-- function with the service-role key, which computes score/found from a model verdict.

-- Clients could insert any score / transcript directly through PostgREST. RLS has no policy
-- for update/delete, so those were already denied; insert is removed here, and the table
-- privileges are revoked as a second layer. SELECT stays (students read their own rows,
-- teachers read their classroom's rows via the existing policies).
drop policy if exists "users may add their arena attempts" on public.arena_attempts;
revoke insert, update, delete, truncate on public.arena_attempts from anon, authenticated;

-- Transcripts are capped by the function (<= 12,000 chars + the flagged text); this bounds the
-- stored size even for a service-role bug. NOT VALID keeps any pre-existing oversized row.
-- Limit is generous because jsonb text escapes control characters (up to 6 bytes each).
alter table public.arena_attempts drop constraint if exists arena_attempts_transcript_size;
alter table public.arena_attempts add constraint arena_attempts_transcript_size
  check (jsonb_typeof(transcript) = 'array' and octet_length(transcript::text) <= 80000) not valid;
