-- ============================================================================
-- CIVIX: AI-Assisted City Infrastructure Issue Reporting & Resolution System
-- Supabase PostgreSQL Schema, Triggers & Row Level Security (RLS)
-- Compliant with Philippine Data Privacy Act of 2012 (RA 10173) principles
-- ============================================================================

-- Enable UUID extension if not already active
create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. ENUMS / DOMAIN CONSTRAINTS
-- ----------------------------------------------------------------------------
do $$ begin
  create type public.user_role as enum (
    'Resident',
    'Administrator',
    'Maintenance Personnel'
  );
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.issue_category as enum (
    'Road and Sidewalk',
    'Street Lighting',
    'Drainage',
    'Public Facilities',
    'General Maintenance'
  );
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.priority_level as enum (
    'Low',
    'Medium',
    'High'
  );
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.report_status as enum (
    'Submitted',
    'Under Review',
    'Assigned',
    'In Progress',
    'Resolved',
    'Declined'
  );
exception
  when duplicate_object then null;
end $$;

-- Ensure 'Declined' exists if enum was already created previously
alter type public.report_status add value if not exists 'Declined';

-- ----------------------------------------------------------------------------
-- 2. TABLES (4 Core Proposal Tables + Future-Ready Nullable Fields)
-- ----------------------------------------------------------------------------

-- Table 1: profiles
create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) >= 2),
  role public.user_role not null default 'Resident',
  created_at timestamptz not null default now()
);

-- Table 2: infrastructure_reports
create table if not exists public.infrastructure_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (user_id) on delete cascade,
  location text not null check (char_length(trim(location)) >= 3),
  description text not null check (char_length(trim(description)) >= 10),
  suggested_category public.issue_category,
  suggested_priority public.priority_level,
  ai_reason text,
  ai_status text not null default 'pending' check (ai_status in ('pending', 'completed', 'manual_review_needed')),
  verified_category public.issue_category,
  verified_priority public.priority_level,
  status public.report_status not null default 'Submitted',
  decline_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz,
  -- Future Phase 2 nullable columns (YOLO11 & Mapbox)
  image_url text,
  latitude double precision,
  longitude double precision
);

-- Table 3: maintenance_assignments
create table if not exists public.maintenance_assignments (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.infrastructure_reports (id) on delete cascade,
  assigned_to uuid not null references public.profiles (user_id) on delete restrict,
  assigned_by uuid references public.profiles (user_id) on delete set null,
  assigned_at timestamptz not null default now(),
  completion_notes text,
  completion_image_url text
);

-- Ensure column exists if table was already created previously
alter table public.maintenance_assignments
  add column if not exists completion_image_url text;

-- Table 4: status_history
create table if not exists public.status_history (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.infrastructure_reports (id) on delete cascade,
  changed_by uuid references public.profiles (user_id) on delete set null,
  previous_status public.report_status,
  new_status public.report_status not null,
  notes text,
  changed_at timestamptz not null default now()
);

-- Table 5: notifications (Admin -> Maintenance dispatch & Resident status alerts)
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  report_id uuid references public.infrastructure_reports (id) on delete cascade,
  title text not null,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- Helpful Indexes
create index if not exists idx_reports_reporter on public.infrastructure_reports (reporter_id);
create index if not exists idx_reports_status on public.infrastructure_reports (status);
create index if not exists idx_reports_created_at on public.infrastructure_reports (created_at desc);
create index if not exists idx_assignments_report on public.maintenance_assignments (report_id);
create index if not exists idx_assignments_assignee on public.maintenance_assignments (assigned_to);
create index if not exists idx_status_history_report on public.status_history (report_id, changed_at asc);
create index if not exists idx_notifications_user on public.notifications (user_id, is_read, created_at desc);

-- ----------------------------------------------------------------------------
-- 3. HELPER FUNCTIONS & TRIGGERS
-- ----------------------------------------------------------------------------

-- Helper function to read current user's role safely inside RLS policies
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where user_id = auth.uid();
$$;

-- Helper functions to avoid circular RLS recursion between reports and assignments
create or replace function public.is_assigned_to_report(p_report_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.maintenance_assignments
    where report_id = p_report_id and assigned_to = auth.uid()
  );
$$;

create or replace function public.is_report_owner(p_report_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.infrastructure_reports
    where id = p_report_id and reporter_id = auth.uid()
  );
$$;

create or replace function public.is_report_resolved(p_report_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.infrastructure_reports
    where id = p_report_id and status = 'Resolved'
  );
$$;

-- Automatically create a Resident profile on new auth.users signup
-- Prevents privilege escalation: self-registration ALWAYS starts as 'Resident'
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (user_id, name, role)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), split_part(new.email, '@', 1)),
    'Resident'
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Auto-update updated_at and resolved_at timestamps on infrastructure_reports
create or replace function public.touch_report_timestamps()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  if new.status = 'Resolved' and old.status is distinct from 'Resolved' then
    new.resolved_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists trg_touch_report_timestamps on public.infrastructure_reports;
create trigger trg_touch_report_timestamps
  before update on public.infrastructure_reports
  for each row execute function public.touch_report_timestamps();

-- Prevent residents from tampering with admin/AI fields on their own report update
create or replace function public.guard_resident_report_update()
returns trigger
language plpgsql
as $$
declare
  actor_role public.user_role;
begin
  actor_role := public.current_user_role();
  if actor_role = 'Resident' then
    if old.status <> 'Submitted' then
      raise exception 'Residents can only edit reports while status is Submitted.';
    end if;
    if new.status is distinct from old.status
      or new.verified_category is distinct from old.verified_category
      or new.verified_priority is distinct from old.verified_priority
      or new.decline_reason is distinct from old.decline_reason then
      raise exception 'Residents cannot modify verified classifications, decline reason, or report status.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_resident_report_update on public.infrastructure_reports;
create trigger trg_guard_resident_report_update
  before update on public.infrastructure_reports
  for each row execute function public.guard_resident_report_update();

-- ----------------------------------------------------------------------------
-- 4. TABLE PRIVILEGES & ROW LEVEL SECURITY (RLS) POLICIES
-- ----------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on public.infrastructure_reports, public.maintenance_assignments to anon;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.current_user_role() to authenticated;
grant execute on function public.is_assigned_to_report(uuid) to authenticated;
grant execute on function public.is_report_owner(uuid) to authenticated;
grant execute on function public.is_report_resolved(uuid) to anon, authenticated;

alter table public.profiles enable row level security;
alter table public.infrastructure_reports enable row level security;
alter table public.maintenance_assignments enable row level security;
alter table public.status_history enable row level security;
alter table public.notifications enable row level security;

-- ---- PROFILES ----
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own resident profile" on public.profiles;
create policy "Users can insert own resident profile"
  on public.profiles for insert
  with check (auth.uid() = user_id and role = 'Resident');

drop policy if exists "Admins can view all profiles" on public.profiles;
create policy "Admins can view all profiles"
  on public.profiles for select
  using (public.current_user_role() = 'Administrator');

drop policy if exists "Maintenance can view staff profiles" on public.profiles;
create policy "Maintenance can view staff profiles"
  on public.profiles for select
  using (
    public.current_user_role() = 'Maintenance Personnel'
    and role in ('Administrator', 'Maintenance Personnel')
  );

drop policy if exists "Users can update own name" on public.profiles;
create policy "Users can update own name"
  on public.profiles for update
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and role = public.current_user_role()
  );

drop policy if exists "Admins can update any profile role" on public.profiles;
create policy "Admins can update any profile role"
  on public.profiles for update
  using (public.current_user_role() = 'Administrator')
  with check (public.current_user_role() = 'Administrator');

drop policy if exists "Admins can delete non-self profiles" on public.profiles;
create policy "Admins can delete non-self profiles"
  on public.profiles for delete
  using (
    public.current_user_role() = 'Administrator'
    and user_id <> auth.uid()
  );

-- ---- INFRASTRUCTURE_REPORTS ----
drop policy if exists "Residents can view own reports" on public.infrastructure_reports;
create policy "Residents can view own reports"
  on public.infrastructure_reports for select
  using (reporter_id = auth.uid());

-- Public Transparency Feed (FYP): anyone can view Resolved infrastructure reports (no PII exposed)
drop policy if exists "Public can view resolved reports for community feed" on public.infrastructure_reports;
create policy "Public can view resolved reports for community feed"
  on public.infrastructure_reports for select
  to anon, authenticated
  using (status = 'Resolved');

drop policy if exists "Admins can view all reports" on public.infrastructure_reports;
create policy "Admins can view all reports"
  on public.infrastructure_reports for select
  using (public.current_user_role() = 'Administrator');

drop policy if exists "Maintenance can view assigned reports" on public.infrastructure_reports;
create policy "Maintenance can view assigned reports"
  on public.infrastructure_reports for select
  using (
    public.current_user_role() = 'Maintenance Personnel'
    and public.is_assigned_to_report(id)
  );

drop policy if exists "Authenticated residents can insert own reports" on public.infrastructure_reports;
create policy "Authenticated residents can insert own reports"
  on public.infrastructure_reports for insert
  with check (
    auth.uid() = reporter_id
    and status = 'Submitted'
    and verified_category is null
    and verified_priority is null
  );

drop policy if exists "Residents can update own submitted reports" on public.infrastructure_reports;
create policy "Residents can update own submitted reports"
  on public.infrastructure_reports for update
  using (reporter_id = auth.uid() and status = 'Submitted')
  with check (reporter_id = auth.uid() and status = 'Submitted');

drop policy if exists "Residents can delete own submitted reports" on public.infrastructure_reports;
create policy "Residents can delete own submitted reports"
  on public.infrastructure_reports for delete
  using (reporter_id = auth.uid() and status = 'Submitted');

drop policy if exists "Admins can update all reports" on public.infrastructure_reports;
create policy "Admins can update all reports"
  on public.infrastructure_reports for update
  using (public.current_user_role() = 'Administrator')
  with check (public.current_user_role() = 'Administrator');

drop policy if exists "Admins can delete reports" on public.infrastructure_reports;
create policy "Admins can delete reports"
  on public.infrastructure_reports for delete
  using (public.current_user_role() = 'Administrator');

drop policy if exists "Maintenance can update status on assigned reports" on public.infrastructure_reports;
create policy "Maintenance can update status on assigned reports"
  on public.infrastructure_reports for update
  using (
    public.current_user_role() = 'Maintenance Personnel'
    and public.is_assigned_to_report(id)
  )
  with check (
    status in ('In Progress', 'Resolved')
  );

-- ---- MAINTENANCE_ASSIGNMENTS ----
drop policy if exists "Admins can manage all assignments" on public.maintenance_assignments;
create policy "Admins can manage all assignments"
  on public.maintenance_assignments for all
  using (public.current_user_role() = 'Administrator')
  with check (public.current_user_role() = 'Administrator');

drop policy if exists "Maintenance can view own assignments" on public.maintenance_assignments;
create policy "Maintenance can view own assignments"
  on public.maintenance_assignments for select
  using (assigned_to = auth.uid());

drop policy if exists "Maintenance can update own assignment notes" on public.maintenance_assignments;
create policy "Maintenance can update own assignment notes"
  on public.maintenance_assignments for update
  using (assigned_to = auth.uid())
  with check (assigned_to = auth.uid());

drop policy if exists "Residents can view assignments for own reports" on public.maintenance_assignments;
create policy "Residents can view assignments for own reports"
  on public.maintenance_assignments for select
  using (public.is_report_owner(report_id));

drop policy if exists "Public can view resolved assignment proofs for feed" on public.maintenance_assignments;
create policy "Public can view resolved assignment proofs for feed"
  on public.maintenance_assignments for select
  to anon, authenticated
  using (public.is_report_resolved(report_id));

-- ---- STATUS_HISTORY ----
drop policy if exists "Admins can view and insert status history" on public.status_history;
create policy "Admins can view and insert status history"
  on public.status_history for all
  using (public.current_user_role() = 'Administrator')
  with check (public.current_user_role() = 'Administrator');

drop policy if exists "Residents can view own report status history" on public.status_history;
create policy "Residents can view own report status history"
  on public.status_history for select
  using (public.is_report_owner(report_id));

drop policy if exists "Residents can insert initial Submitted history" on public.status_history;
create policy "Residents can insert initial Submitted history"
  on public.status_history for insert
  with check (
    changed_by = auth.uid()
    and new_status = 'Submitted'
    and public.is_report_owner(report_id)
  );

drop policy if exists "Maintenance can view and insert assigned history" on public.status_history;
create policy "Maintenance can view and insert assigned history"
  on public.status_history for select
  using (public.is_assigned_to_report(report_id));

drop policy if exists "Maintenance can record progress history" on public.status_history;
create policy "Maintenance can record progress history"
  on public.status_history for insert
  with check (
    changed_by = auth.uid()
    and new_status in ('In Progress', 'Resolved')
    and public.is_assigned_to_report(report_id)
  );

-- ---- NOTIFICATIONS ----
drop policy if exists "Users can view own notifications" on public.notifications;
create policy "Users can view own notifications"
  on public.notifications for select
  using (user_id = auth.uid());

drop policy if exists "Users can mark own notifications read" on public.notifications;
create policy "Users can mark own notifications read"
  on public.notifications for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Staff can create notifications" on public.notifications;
create policy "Staff can create notifications"
  on public.notifications for insert
  with check (
    public.current_user_role() in ('Administrator', 'Maintenance Personnel')
  );

-- ----------------------------------------------------------------------------
-- 5. SUPABASE STORAGE BUCKET FOR DAMAGE PHOTOS (report-images)
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('report-images', 'report-images', true)
on conflict (id) do nothing;

drop policy if exists "Public can view report images" on storage.objects;
create policy "Public can view report images"
  on storage.objects for select
  using (bucket_id = 'report-images');

drop policy if exists "Authenticated users can upload report images" on storage.objects;
create policy "Authenticated users can upload report images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'report-images');

-- Backfill profiles for any auth.users accounts created before this schema ran
insert into public.profiles (user_id, name, role)
select
  u.id,
  coalesce(nullif(trim(u.raw_user_meta_data ->> 'name'), ''), split_part(u.email, '@', 1)),
  'Resident'
from auth.users u
on conflict (user_id) do nothing;

-- ============================================================================
-- OPTIONAL: Promote your first user to Administrator after signing up:
-- update public.profiles set role = 'Administrator' where user_id = '<YOUR-UUID>';
-- ============================================================================
