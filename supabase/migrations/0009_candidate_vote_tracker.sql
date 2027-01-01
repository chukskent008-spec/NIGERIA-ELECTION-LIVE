-- Candidate-by-candidate polling-unit results with a public aggregate view.
-- Only verified/published polling-unit entries contribute to public totals.
create table if not exists public.election_candidates (
  id uuid primary key default gen_random_uuid(),
  election_event_id uuid not null references public.election_events(id) on delete cascade,
  state_name text not null,
  candidate_name text not null,
  party_name text not null,
  party_abbreviation text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint election_candidates_state_check check (length(trim(state_name)) between 2 and 80),
  constraint election_candidates_name_check check (length(trim(candidate_name)) between 2 and 180),
  constraint election_candidates_party_check check (length(trim(party_name)) between 2 and 120),
  unique (election_event_id, state_name, candidate_name, party_name)
);

create table if not exists public.polling_unit_candidate_results (
  id uuid primary key default gen_random_uuid(),
  election_event_id uuid not null references public.election_events(id) on delete cascade,
  candidate_id uuid not null references public.election_candidates(id) on delete cascade,
  state_name text not null,
  lga_name text not null,
  ward_name text,
  polling_unit_code text not null,
  polling_unit_name text,
  votes bigint not null check (votes >= 0),
  source_name text not null,
  source_url text not null check (source_url ~ '^https?://'),
  result_document_url text check (result_document_url is null or result_document_url ~ '^https?://'),
  verification_status text not null default 'pending_review'
    check (verification_status in ('pending_review','verified','published','rejected','disputed')),
  verification_note text,
  verified_at timestamptz,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint polling_result_location_check check (
    length(trim(state_name)) between 2 and 80
    and length(trim(lga_name)) between 2 and 100
    and length(trim(polling_unit_code)) between 2 and 100
  ),
  unique (election_event_id, candidate_id, polling_unit_code)
);

create index if not exists election_candidates_event_state_idx
  on public.election_candidates(election_event_id, state_name);
create index if not exists polling_unit_results_public_idx
  on public.polling_unit_candidate_results(election_event_id, state_name, verification_status);
create index if not exists polling_unit_results_candidate_idx
  on public.polling_unit_candidate_results(candidate_id, verification_status);

alter table public.election_candidates enable row level security;
alter table public.polling_unit_candidate_results enable row level security;

drop policy if exists "Public can read election candidates" on public.election_candidates;
create policy "Public can read election candidates"
  on public.election_candidates for select to anon, authenticated using (true);

drop policy if exists "Admins manage election candidates" on public.election_candidates;
create policy "Admins manage election candidates"
  on public.election_candidates for all to authenticated
  using (public.is_election_admin()) with check (public.is_election_admin());

drop policy if exists "Public can read published polling unit results" on public.polling_unit_candidate_results;
create policy "Public can read published polling unit results"
  on public.polling_unit_candidate_results for select to anon, authenticated
  using (verification_status = 'published');

drop policy if exists "Admins manage polling unit results" on public.polling_unit_candidate_results;
create policy "Admins manage polling unit results"
  on public.polling_unit_candidate_results for all to authenticated
  using (public.is_election_admin()) with check (public.is_election_admin());

grant select on public.election_candidates to anon, authenticated;
grant select on public.polling_unit_candidate_results to anon, authenticated;
grant insert, update, delete on public.election_candidates to authenticated;
grant insert, update, delete on public.polling_unit_candidate_results to authenticated;

create or replace view public.candidate_vote_totals
with (security_invoker = true) as
select
  c.election_event_id,
  c.state_name,
  c.id as candidate_id,
  c.candidate_name,
  c.party_name,
  c.party_abbreviation,
  coalesce(sum(r.votes), 0)::bigint as total_votes,
  count(distinct r.polling_unit_code)::integer as polling_units_reported,
  max(r.published_at) as latest_result_at
from public.election_candidates c
left join public.polling_unit_candidate_results r
  on r.candidate_id = c.id
 and r.election_event_id = c.election_event_id
 and r.verification_status = 'published'
group by c.election_event_id, c.state_name, c.id, c.candidate_name, c.party_name, c.party_abbreviation;

grant select on public.candidate_vote_totals to anon, authenticated;

comment on table public.polling_unit_candidate_results is
  'Candidate-level polling-unit tallies. Only published, source-backed entries appear in public totals; never stores voter identities or ballot choices.';
comment on view public.candidate_vote_totals is
  'Aggregated candidate vote totals by state, calculated only from published polling-unit result entries.';
