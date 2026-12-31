-- Nigeria Election Live: private citizen report intake
-- Apply after 0001_initial_schema.sql. Public feeds never expose raw submissions.
create table public.citizen_report_submissions (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in (
    'voting_access','materials_or_logistics','intimidation_or_coercion',
    'violence_or_safety','process_irregularity','accessibility','other'
  )),
  state_name text not null check (state_name in (
    'Abia','Adamawa','Akwa Ibom','Anambra','Bauchi','Bayelsa','Benue','Borno',
    'Cross River','Delta','Ebonyi','Edo','Ekiti','Enugu','FCT','Gombe','Imo',
    'Jigawa','Kaduna','Kano','Katsina','Kebbi','Kogi','Kwara','Lagos','Nasarawa',
    'Niger','Ogun','Ondo','Osun','Oyo','Plateau','Rivers','Sokoto','Taraba',
    'Yobe','Zamfara'
  )),
  lga_name text check (lga_name is null or length(lga_name) between 2 and 80),
  description text not null check (length(trim(description)) between 30 and 2000),
  observed_at timestamptz,
  consent_to_review boolean not null check (consent_to_review = true),
  status text not null default 'pending_review'
    check (status in ('pending_review','under_review','verified','rejected','disputed')),
  created_at timestamptz not null default now()
);

create index citizen_reports_review_idx
  on public.citizen_report_submissions(status, created_at desc);
create index citizen_reports_owner_idx
  on public.citizen_report_submissions(reporter_id, created_at desc);

alter table public.citizen_report_submissions enable row level security;

-- Signed-in users may submit a report only as themselves and may read only their own submissions.
-- No public/anonymous insert, no user updates/deletes, and no public access to raw reports.
create policy "Signed-in users can submit own reports"
  on public.citizen_report_submissions
  for insert to authenticated
  with check (reporter_id = auth.uid() and status = 'pending_review');

create policy "Users can read own report submissions"
  on public.citizen_report_submissions
  for select to authenticated
  using (reporter_id = auth.uid());

-- Moderation and publication happen only through a trusted server using service-role credentials.
