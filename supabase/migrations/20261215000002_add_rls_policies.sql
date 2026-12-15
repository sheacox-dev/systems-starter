-- =====================================================================
-- Problem Tracker: who can do what
--
-- Two separate checks, and a request has to pass both:
--   1. GRANT:  may this kind of visitor use the table at all?
--              Signed-in people (authenticated): yes. Everyone else (anon): no.
--   2. POLICY: which rows? Only rows where user_id = auth.uid(), the id of
--              the signed-in person.
--
--   USING      checks rows that already exist (read, change, delete).
--   WITH CHECK checks the new version of a row (add, change), so nobody can
--              create a row for someone else or hand one over.
--
-- (select auth.uid()) is the same as auth.uid(), but Postgres looks it up
-- once per query instead of once per row.
-- =====================================================================

begin;

-- problems
revoke all on public.problems from anon, authenticated;
grant select, insert, update, delete on public.problems to authenticated;
create policy "Read own problems" on public.problems
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Add own problems" on public.problems
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Change own problems" on public.problems
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Delete own problems" on public.problems
  for delete to authenticated using (user_id = (select auth.uid()));

-- checklist_items
revoke all on public.checklist_items from anon, authenticated;
grant select, insert, update, delete on public.checklist_items to authenticated;
create policy "Read own checklist_items" on public.checklist_items
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Add own checklist_items" on public.checklist_items
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Change own checklist_items" on public.checklist_items
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Delete own checklist_items" on public.checklist_items
  for delete to authenticated using (user_id = (select auth.uid()));

-- comments
revoke all on public.comments from anon, authenticated;
grant select, insert, update, delete on public.comments to authenticated;
create policy "Read own comments" on public.comments
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Add own comments" on public.comments
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Change own comments" on public.comments
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Delete own comments" on public.comments
  for delete to authenticated using (user_id = (select auth.uid()));

-- history_entries
revoke all on public.history_entries from anon, authenticated;
grant select, insert, update, delete on public.history_entries to authenticated;
create policy "Read own history_entries" on public.history_entries
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Add own history_entries" on public.history_entries
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Change own history_entries" on public.history_entries
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Delete own history_entries" on public.history_entries
  for delete to authenticated using (user_id = (select auth.uid()));

-- time_entries
revoke all on public.time_entries from anon, authenticated;
grant select, insert, update, delete on public.time_entries to authenticated;
create policy "Read own time_entries" on public.time_entries
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Add own time_entries" on public.time_entries
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Change own time_entries" on public.time_entries
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Delete own time_entries" on public.time_entries
  for delete to authenticated using (user_id = (select auth.uid()));

-- attachments
revoke all on public.attachments from anon, authenticated;
grant select, insert, update, delete on public.attachments to authenticated;
create policy "Read own attachments" on public.attachments
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Add own attachments" on public.attachments
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Change own attachments" on public.attachments
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Delete own attachments" on public.attachments
  for delete to authenticated using (user_id = (select auth.uid()));

-- problem_links
revoke all on public.problem_links from anon, authenticated;
grant select, insert, update, delete on public.problem_links to authenticated;
create policy "Read own problem_links" on public.problem_links
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Add own problem_links" on public.problem_links
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Change own problem_links" on public.problem_links
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Delete own problem_links" on public.problem_links
  for delete to authenticated using (user_id = (select auth.uid()));

-- saved_views
revoke all on public.saved_views from anon, authenticated;
grant select, insert, update, delete on public.saved_views to authenticated;
create policy "Read own saved_views" on public.saved_views
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Add own saved_views" on public.saved_views
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Change own saved_views" on public.saved_views
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Delete own saved_views" on public.saved_views
  for delete to authenticated using (user_id = (select auth.uid()));

-- user_settings
revoke all on public.user_settings from anon, authenticated;
grant select, insert, update, delete on public.user_settings to authenticated;
create policy "Read own user_settings" on public.user_settings
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Add own user_settings" on public.user_settings
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Change own user_settings" on public.user_settings
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Delete own user_settings" on public.user_settings
  for delete to authenticated using (user_id = (select auth.uid()));

commit;
