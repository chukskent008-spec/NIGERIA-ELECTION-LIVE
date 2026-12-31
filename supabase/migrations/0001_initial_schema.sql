-- Nigeria Election Live: initial Supabase schema
-- Apply in a new Supabase project via SQL Editor. Never commit service-role keys.
create extension if not exists pgcrypto;

create type public.publication_status as enum ('draft','pending_review','verified','published','rejected','disputed');
create type public.information_kind as enum ('official_notice','irev_upload','media_report','observer_report','incident','turnout','result');

create table public.sources (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  source_type text not null check (source_type in ('official','irev','media','observer','other')),
  url text not null,
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint sources_url_http check (url ~ '^https?://')
);

create table public.election_events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  election_level text not null check (election_level in ('national','state','fct')),
  scheduled_for date not null,
  schedule_source_id uuid references public.sources(id),
  schedule_note text,
  updated_at timestamptz not null default now()
);

create table public.updates (
  id uuid primary key default gen_random_uuid(),
  kind public.information_kind not null,
  headline text not null,
  summary text not null,
  state_name text,
  lga_name text,
  polling_unit_code text,
  source_id uuid not null references public.sources(id),
  source_url text not null,
  observed_at timestamptz,
  published_at timestamptz,
  status public.publication_status not null default 'pending_review',
  verification_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint updates_source_url_http check (source_url ~ '^https?://'),
  constraint updates_location_required check (
    state_name is not null or kind in ('official_notice','media_report')
  )
);

create table public.incident_reports (
  update_id uuid primary key references public.updates(id) on delete cascade,
  incident_type text not null,
  severity text not null check (severity in ('low','moderate','high','critical','unknown')),
  corroboration_count integer not null default 0 check (corroboration_count >= 0),
  evidence_summary text,
  safety_redacted boolean not null default true
);

create table public.result_records (
  update_id uuid primary key references public.updates(id) on delete cascade,
  election_event_id uuid not null references public.election_events(id),
  result_stage text not null check (result_stage in ('polling_unit','ward','lga','state','national')),
  candidate_or_party text,
  votes integer check (votes is null or votes >= 0),
  document_reference text,
  declaration_authority text,
  is_official_declaration boolean not null default false
);

create table public.turnout_observations (
  update_id uuid primary key references public.updates(id) on delete cascade,
  election_event_id uuid not null references public.election_events(id),
  reporting_stage text not null check (reporting_stage in ('polling_unit','ward','lga','state','national')),
  accredited_voters integer check (accredited_voters is null or accredited_voters >= 0),
  registered_voters integer check (registered_voters is null or registered_voters >= 0),
  turnout_percent numeric(5,2) check (turnout_percent is null or turnout_percent between 0 and 100),
  check (registered_voters is null or accredited_voters is null or accredited_voters <= registered_voters)
);

create index updates_publication_idx on public.updates(status, published_at desc);
create index updates_location_idx on public.updates(state_name, lga_name);
create index updates_kind_idx on public.updates(kind, observed_at desc);

alter table public.sources enable row level security;
alter table public.election_events enable row level security;
alter table public.updates enable row level security;
alter table public.incident_reports enable row level security;
alter table public.result_records enable row level security;
alter table public.turnout_observations enable row level security;

-- Anonymous/mobile clients can read active sources and published material only.
create policy "Public can read active sources" on public.sources
  for select to anon, authenticated using (is_active = true);
create policy "Public can read election events" on public.election_events
  for select to anon, authenticated using (true);
create policy "Public can read published updates" on public.updates
  for select to anon, authenticated using (status = 'published');
create policy "Public can read incident details for published updates" on public.incident_reports
  for select to anon, authenticated using (
    exists (select 1 from public.updates u where u.id = update_id and u.status = 'published')
  );
create policy "Public can read results for published updates" on public.result_records
  for select to anon, authenticated using (
    exists (select 1 from public.updates u where u.id = update_id and u.status = 'published')
  );
create policy "Public can read turnout for published updates" on public.turnout_observations
  for select to anon, authenticated using (
    exists (select 1 from public.updates u where u.id = update_id and u.status = 'published')
  );

-- Intentionally no anon/authenticated INSERT, UPDATE or DELETE policies.
-- Trusted ingestion/moderation must use a server-side service role, never a mobile app key.
