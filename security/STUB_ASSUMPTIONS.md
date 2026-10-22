# Stub schema assumptions

`profiles`, `step_completions` and `quiz_attempts` are never created by any migration in `supabase/migrations`
(the third migration alters them and would fail on an empty database). `stub_migration.sql` creates them in the
throwaway workdir only. RLS is enabled with **no policies**; `202610170001_teacher_classrooms.sql` installs the real ones.

**Every column below is inferred, not read from production.** Evidence in parentheses.

## profiles
| Column | Stub definition | Basis |
|---|---|---|
| `id` | `uuid primary key references auth.users on delete cascade` | policies use `id = auth.uid()`; client inserts `id: user.id` (ProfileContext.tsx). **Guess:** the FK / cascade. |
| `display_name` | `text not null unique` | client inserts it; code maps error 23505 to "name already taken". **Guess:** not null. |
| `avatar_color` | `text not null default '#46EA85'` | client inserts it. **Guess:** type, default, not null. |
| `bio` | `text not null default ''` | `Profile` type. **Guess:** type, default. |
| `created_at` | `timestamptz not null default now()` | `Profile` type. **Guess:** default. |
| `current_streak`, `longest_streak` | `integer not null default 0` | `Profile` type. **Guess:** type, default. |
| `last_active_date` | `date` (nullable) | `Profile` type and the `touch_profile_activity` trigger. **Guess:** `date` vs `timestamptz`. |

`role` and `last_active_at` are added by the migration itself.

## step_completions
| Column | Stub definition | Basis |
|---|---|---|
| `user_id` | `uuid not null references auth.users on delete cascade` | queries and policies. **Guess:** FK. |
| `module_id` | `text not null` | client upsert; leaderboard groups by it. |
| `step_id` | `text not null` | client upsert; leaderboard parses suffixes like `-article`. |
| primary key | `(user_id, step_id)` | client uses `upsert` with no `onConflict`, implying a PK/unique on these. **Guess.** |

`completed_at` is added by the migration.

## quiz_attempts
| Column | Stub definition | Basis |
|---|---|---|
| `id` | `bigint generated always as identity primary key` | **Guess:** not read by any code. |
| `user_id` | `uuid not null references auth.users on delete cascade` | queries. **Guess:** FK. |
| `module_id` | `text not null` | client. |
| `score`, `total` | `integer not null` | client (`score`, `total`). **Guess:** type, no check constraints. |
| `passed` | `boolean not null` | client. |
| `attempted_at` | `timestamptz not null default now()` | client orders by it. **Guess:** default. |

## Not stubbed
Any other production tables, columns, triggers, grants or legacy policies. The migration drops all existing policies on these three
tables, so legacy policies cannot change the results, but **column-level grants, triggers and constraints on the real tables could**
(for example a trigger that blocks `role` changes on `profiles`).
