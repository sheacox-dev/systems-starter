-- =====================================================================
-- policies.sql: Row Level Security (RLS) for the tables in schema.sql
-- Run in the Supabase SQL editor after schema.sql. Safe to run again.
--
-- Why: the app's publishable key is built into browser code, so anyone
-- can read it. RLS is what stops one person reading or changing another
-- person's rows. With RLS on and no matching policy, every request is
-- refused, so these policies say exactly what IS allowed:
--
--   A signed-in user can see, add, change, and delete only rows whose
--   user_id is their own id. Signed-out visitors ("anon") get nothing.
--
-- (select auth.uid()) is written inside a select so Postgres works it out
-- once per query instead of once per row.
--
-- The composite foreign keys in schema.sql already stop a task pointing
-- at someone else's area or course; these policies stop the reading.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- AREAS
-- ---------------------------------------------------------------------
alter table public.areas enable row level security;

drop policy if exists "areas: read own"   on public.areas;
drop policy if exists "areas: add own"    on public.areas;
drop policy if exists "areas: change own" on public.areas;
drop policy if exists "areas: delete own" on public.areas;

create policy "areas: read own" on public.areas
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "areas: add own" on public.areas
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "areas: change own" on public.areas
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "areas: delete own" on public.areas
  for delete to authenticated using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------
-- COURSES
-- ---------------------------------------------------------------------
alter table public.courses enable row level security;

drop policy if exists "courses: read own"   on public.courses;
drop policy if exists "courses: add own"    on public.courses;
drop policy if exists "courses: change own" on public.courses;
drop policy if exists "courses: delete own" on public.courses;

create policy "courses: read own" on public.courses
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "courses: add own" on public.courses
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "courses: change own" on public.courses
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "courses: delete own" on public.courses
  for delete to authenticated using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------
-- TASKS
-- ---------------------------------------------------------------------
alter table public.tasks enable row level security;

drop policy if exists "tasks: read own"   on public.tasks;
drop policy if exists "tasks: add own"    on public.tasks;
drop policy if exists "tasks: change own" on public.tasks;
drop policy if exists "tasks: delete own" on public.tasks;

create policy "tasks: read own" on public.tasks
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "tasks: add own" on public.tasks
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "tasks: change own" on public.tasks
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "tasks: delete own" on public.tasks
  for delete to authenticated using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------
-- EVENTS
-- ---------------------------------------------------------------------
alter table public.events enable row level security;

drop policy if exists "events: read own"   on public.events;
drop policy if exists "events: add own"    on public.events;
drop policy if exists "events: change own" on public.events;
drop policy if exists "events: delete own" on public.events;

create policy "events: read own" on public.events
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "events: add own" on public.events
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "events: change own" on public.events
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "events: delete own" on public.events
  for delete to authenticated using ((select auth.uid()) = user_id);

-- No new indexes needed: every table already has an index that starts
-- with user_id in schema.sql (areas through its unique (user_id, name)).

commit;
