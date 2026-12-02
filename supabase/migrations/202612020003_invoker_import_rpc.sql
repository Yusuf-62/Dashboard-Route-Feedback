alter function public.import_visit_rows(uuid, jsonb) security invoker;
revoke all on function public.import_visit_rows(uuid, jsonb) from public, anon;
grant execute on function public.import_visit_rows(uuid, jsonb) to authenticated;
