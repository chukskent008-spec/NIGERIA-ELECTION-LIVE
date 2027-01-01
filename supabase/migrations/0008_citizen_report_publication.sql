-- Public, curated publication of verified citizen reports.
-- Raw submissions and reporter identities remain private.
create table public.citizen_report_publications (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null unique references public.citizen_report_submissions(id) on delete restrict,
  category text not null,
  state_name text not null,
  lga_name text,
  headline text not null check (length(trim(headline)) between 8 and 160),
  summary text not null check (length(trim(summary)) between 30 and 1200),
  observed_at timestamptz,
  verification_note text not null check (length(trim(verification_note)) between 10 and 1000),
  published_at timestamptz not null default now(),
  published_by uuid not null references auth.users(id)
);
create index citizen_report_publications_feed_idx
  on public.citizen_report_publications(published_at desc);

alter table public.citizen_report_publications enable row level security;

grant select on public.citizen_report_publications to anon, authenticated;
grant insert, update, delete on public.citizen_report_publications to authenticated;

create policy "Public can read curated citizen report publications"
  on public.citizen_report_publications
  for select to anon, authenticated
  using (true);

create policy "Admins can publish verified citizen reports"
  on public.citizen_report_publications
  for insert to authenticated
  with check (
    public.is_election_admin()
    and published_by = auth.uid()
    and exists (
      select 1 from public.citizen_report_submissions r
      where r.id = report_id and r.status = 'verified'
    )
  );

create policy "Admins can edit published citizen reports"
  on public.citizen_report_publications
  for update to authenticated
  using (public.is_election_admin())
  with check (
    public.is_election_admin()
    and exists (
      select 1 from public.citizen_report_submissions r
      where r.id = report_id and r.status = 'verified'
    )
  );

create policy "Admins can unpublish citizen reports"
  on public.citizen_report_publications
  for delete to authenticated
  using (public.is_election_admin());
