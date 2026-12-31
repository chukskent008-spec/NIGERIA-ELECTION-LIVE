-- Nigeria Election Live: administrator roles and report moderation
-- Apply after 0002_citizen_report_intake.sql.
create table public.election_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'reviewer' check (role in ('reviewer','administrator')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.election_admins enable row level security;

-- No client-side insert/update/delete policies: administrators are provisioned
-- manually by the project owner in the Supabase SQL Editor.
create policy "Admins can read own role"
  on public.election_admins for select to authenticated
  using (user_id = auth.uid());

create or replace function public.is_election_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.election_admins
    where user_id = auth.uid() and is_active = true
  );
$$;
revoke all on function public.is_election_admin() from public;
grant execute on function public.is_election_admin() to authenticated;

alter table public.citizen_report_submissions
  add column if not exists reviewer_note text,
  add column if not exists reviewed_at timestamptz,
  add column if not exists reviewed_by uuid references auth.users(id);

create policy "Admins can review all citizen reports"
  on public.citizen_report_submissions
  for select to authenticated
  using (public.is_election_admin());

create policy "Admins can update citizen report review fields"
  on public.citizen_report_submissions
  for update to authenticated
  using (public.is_election_admin())
  with check (
    public.is_election_admin()
    and status in ('pending_review','under_review','verified','rejected','disputed')
  );

create table public.citizen_report_review_audit (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.citizen_report_submissions(id) on delete cascade,
  reviewer_id uuid not null references auth.users(id),
  old_status text not null,
  new_status text not null,
  reviewer_note text,
  changed_at timestamptz not null default now()
);
alter table public.citizen_report_review_audit enable row level security;

create policy "Admins can read report review audit"
  on public.citizen_report_review_audit
  for select to authenticated
  using (public.is_election_admin());

create or replace function public.log_citizen_report_review()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.reporter_id is distinct from old.reporter_id
     or new.category is distinct from old.category
     or new.state_name is distinct from old.state_name
     or new.lga_name is distinct from old.lga_name
     or new.description is distinct from old.description
     or new.consent_to_review is distinct from old.consent_to_review
     or new.created_at is distinct from old.created_at then
    raise exception 'Report content and reporter details are immutable after submission';
  end if;
  if old.status is distinct from new.status
     or old.reviewer_note is distinct from new.reviewer_note then
    new.reviewed_at := now();
    new.reviewed_by := auth.uid();
    insert into public.citizen_report_review_audit
      (report_id, reviewer_id, old_status, new_status, reviewer_note)
    values
      (new.id, auth.uid(), old.status, new.status, new.reviewer_note);
  end if;
  return new;
end;
$$;

create trigger citizen_report_review_audit_trigger
before update on public.citizen_report_submissions
for each row execute function public.log_citizen_report_review();

-- Public publication remains a separate trusted workflow. A reviewer cannot
-- turn a citizen report directly into a public feed item from the mobile app.
