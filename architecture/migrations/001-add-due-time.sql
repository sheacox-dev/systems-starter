-- =====================================================================
-- 001-add-due-time.sql
-- v1 items can have an optional time (S1-AC10, decision D2). The tasks
-- table only had a date, so this adds a nullable time column.
-- Null means 11:59 PM that day. Safe to run more than once.
-- schema.sql already includes this column for fresh databases.
-- =====================================================================
alter table public.tasks add column if not exists due_time time;
