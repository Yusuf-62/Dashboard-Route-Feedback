grant usage on schema private to authenticated;
alter table private.admin_users enable row level security;
alter table private.admin_users add column if not exists login_id text;
create unique index if not exists admin_users_login_id_lower_uidx on private.admin_users(lower(login_id)) where login_id is not null;
create or replace function private.is_route_feedback_admin()
returns boolean language sql stable security definer set search_path=''
as $$ select exists(select 1 from private.admin_users a where a.user_id=(select auth.uid()) and a.enabled=true); $$;
revoke all on function private.is_route_feedback_admin() from public,anon;
grant execute on function private.is_route_feedback_admin() to authenticated;
drop policy if exists route_feedback_admin_read_import_batches on public.import_batches;
create policy route_feedback_admin_read_import_batches on public.import_batches for select to authenticated using ((select private.is_route_feedback_admin()));
drop policy if exists route_feedback_admin_insert_import_batches on public.import_batches;
create policy route_feedback_admin_insert_import_batches on public.import_batches for insert to authenticated with check ((select private.is_route_feedback_admin()));
drop policy if exists route_feedback_admin_update_import_batches on public.import_batches;
create policy route_feedback_admin_update_import_batches on public.import_batches for update to authenticated using ((select private.is_route_feedback_admin())) with check ((select private.is_route_feedback_admin()));
drop policy if exists route_feedback_admin_manage_visit_records on public.visit_records;
create policy route_feedback_admin_manage_visit_records on public.visit_records for all to authenticated using ((select private.is_route_feedback_admin())) with check ((select private.is_route_feedback_admin()));
revoke all on function public.is_route_feedback_admin() from public,anon,authenticated;
drop function if exists public.is_route_feedback_admin();