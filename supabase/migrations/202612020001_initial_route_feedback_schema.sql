create schema if not exists private;

create table if not exists private.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);
revoke all on schema private from public, anon, authenticated;
revoke all on all tables in schema private from public, anon, authenticated;

create or replace function public.is_route_feedback_admin()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from private.admin_users a
    where a.user_id = (select auth.uid()) and a.enabled = true
  );
$$;
revoke all on function public.is_route_feedback_admin() from public, anon;
grant execute on function public.is_route_feedback_admin() to authenticated;

create table if not exists public.import_batches (
  id uuid primary key default gen_random_uuid(),
  source_file_name text not null,
  status text not null default 'processing' check (status in ('processing','completed','failed')),
  total_rows integer not null default 0 check (total_rows >= 0),
  inserted_rows integer not null default 0 check (inserted_rows >= 0),
  duplicate_rows integer not null default 0 check (duplicate_rows >= 0),
  error_message text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  finished_at timestamptz,
  constraint import_batch_counts_valid check (inserted_rows + duplicate_rows <= total_rows)
);

create table if not exists public.visit_records (
  id bigint generated always as identity primary key,
  import_batch_id uuid references public.import_batches(id) on delete set null,
  source_row_number integer check (source_row_number is null or source_row_number > 0),
  region text,
  depot_code text,
  depot_name text,
  visit_date date not null,
  sales_id text,
  sales_name text,
  customer_id text,
  customer_name text,
  payment text,
  customer_type text,
  reason_id text,
  reason text,
  start_time time,
  end_time time,
  travel_time time,
  duration time,
  day smallint not null check (day between 1 and 31),
  visit_number smallint,
  last_store text,
  outcome_reason text,
  sales_type text,
  ec numeric(14,4),
  target_ec text,
  under_two_minutes smallint check (under_two_minutes is null or under_two_minutes >= 0),
  sku_per_invoice numeric(14,4),
  sdd time,
  check_result text,
  std_pc numeric(14,4),
  pc_percent numeric(14,6),
  std_first_outlet time,
  first_outlet_status text,
  row_fingerprint char(64) not null unique check (row_fingerprint ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  constraint visit_day_matches_date check (day = extract(day from visit_date)::smallint)
);

create index if not exists visit_records_visit_date_idx on public.visit_records (visit_date);
create index if not exists visit_records_depot_date_idx on public.visit_records (depot_name, visit_date);
create index if not exists visit_records_sales_date_idx on public.visit_records (sales_name, visit_date);
create index if not exists visit_records_import_batch_idx on public.visit_records (import_batch_id);

alter table public.import_batches enable row level security;
alter table public.visit_records enable row level security;
revoke all on public.import_batches from anon, authenticated;
revoke all on public.visit_records from anon, authenticated;
grant select, insert, update on public.import_batches to authenticated;
grant select, insert, update, delete on public.visit_records to authenticated;
grant usage, select on sequence public.visit_records_id_seq to authenticated;

drop policy if exists route_feedback_admin_read_import_batches on public.import_batches;
create policy route_feedback_admin_read_import_batches on public.import_batches
  for select to authenticated using ((select public.is_route_feedback_admin()));
drop policy if exists route_feedback_admin_insert_import_batches on public.import_batches;
create policy route_feedback_admin_insert_import_batches on public.import_batches
  for insert to authenticated with check ((select public.is_route_feedback_admin()));
drop policy if exists route_feedback_admin_update_import_batches on public.import_batches;
create policy route_feedback_admin_update_import_batches on public.import_batches
  for update to authenticated using ((select public.is_route_feedback_admin()))
  with check ((select public.is_route_feedback_admin()));
drop policy if exists route_feedback_admin_manage_visit_records on public.visit_records;
create policy route_feedback_admin_manage_visit_records on public.visit_records
  for all to authenticated using ((select public.is_route_feedback_admin()))
  with check ((select public.is_route_feedback_admin()));

create or replace function public.import_visit_rows(p_batch_id uuid, p_rows jsonb)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_total integer;
  v_inserted integer;
  v_duplicates integer;
begin
  if not (select public.is_route_feedback_admin()) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if jsonb_typeof(p_rows) <> 'array' then
    raise exception 'p_rows_must_be_array' using errcode = '22023';
  end if;
  v_total := jsonb_array_length(p_rows);
  if v_total = 0 or v_total > 10000 then
    raise exception 'row_count_out_of_range' using errcode = '22023';
  end if;
  if not exists (select 1 from public.import_batches where id = p_batch_id and status = 'processing') then
    raise exception 'import_batch_not_found_or_not_processing' using errcode = '22023';
  end if;

  insert into public.visit_records (
    import_batch_id, source_row_number, region, depot_code, depot_name, visit_date,
    sales_id, sales_name, customer_id, customer_name, payment, customer_type,
    reason_id, reason, start_time, end_time, travel_time, duration, day,
    visit_number, last_store, outcome_reason, sales_type, ec, target_ec,
    under_two_minutes, sku_per_invoice, sdd, check_result, std_pc, pc_percent,
    std_first_outlet, first_outlet_status, row_fingerprint
  )
  select p_batch_id, x.source_row_number, x.region, x.depot_code, x.depot_name, x.visit_date,
    x.sales_id, x.sales_name, x.customer_id, x.customer_name, x.payment, x.customer_type,
    x.reason_id, x.reason, x.start_time, x.end_time, x.travel_time, x.duration, x.day,
    x.visit_number, x.last_store, x.outcome_reason, x.sales_type, x.ec, x.target_ec,
    x.under_two_minutes, x.sku_per_invoice, x.sdd, x.check_result, x.std_pc, x.pc_percent,
    x.std_first_outlet, x.first_outlet_status, x.row_fingerprint
  from jsonb_to_recordset(p_rows) as x(
    source_row_number integer, region text, depot_code text, depot_name text, visit_date date,
    sales_id text, sales_name text, customer_id text, customer_name text, payment text,
    customer_type text, reason_id text, reason text, start_time time, end_time time,
    travel_time time, duration time, day smallint, visit_number smallint, last_store text,
    outcome_reason text, sales_type text, ec numeric, target_ec text, under_two_minutes smallint,
    sku_per_invoice numeric, sdd time, check_result text, std_pc numeric, pc_percent numeric,
    std_first_outlet time, first_outlet_status text, row_fingerprint text
  )
  on conflict (row_fingerprint) do nothing;

  get diagnostics v_inserted = row_count;
  v_duplicates := v_total - v_inserted;
  update public.import_batches set total_rows = v_total, inserted_rows = v_inserted,
    duplicate_rows = v_duplicates, status = 'completed', finished_at = now(), error_message = null
  where id = p_batch_id;
  return jsonb_build_object('batch_id', p_batch_id, 'total_rows', v_total,
    'inserted_rows', v_inserted, 'duplicate_rows', v_duplicates, 'status', 'completed');
end;
$$;
revoke all on function public.import_visit_rows(uuid, jsonb) from public, anon;
grant execute on function public.import_visit_rows(uuid, jsonb) to authenticated;
