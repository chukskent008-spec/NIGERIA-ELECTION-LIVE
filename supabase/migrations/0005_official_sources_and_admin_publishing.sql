-- Nigeria Election Live: trusted official sources and administrator publishing
-- Apply after 0004_public_updates_read_grant.sql.
-- This does not scrape or auto-publish anything. It registers authoritative links
-- and permits explicitly authorised admins to publish sourced, reviewed updates.

create unique index if not exists sources_url_unique_idx on public.sources (url);

insert into public.sources (name, source_type, url, description, is_active)
values
  ('INEC official website', 'official', 'https://www.inecnigeria.org/', 'Primary website of the Independent National Electoral Commission.', true),
  ('INEC Press Releases and Speeches', 'official', 'https://www.inecnigeria.org/press', 'Official notices, press releases, statutory notices and voter information published by INEC.', true),
  ('INEC 2027 General Elections Update', 'official', 'https://inecnigeria.org/press/2027-general-elections-update', 'INEC hub for official 2027 General Election updates and statutory notices.', true),
  ('INEC Voter Services Portal', 'official', 'https://cvr.inecnigeria.org/', 'INEC voter services portal for voter registration and related services.', true)
on conflict (url) do update
set name = excluded.name,
    source_type = excluded.source_type,
    description = excluded.description,
    is_active = true;

grant usage on schema public to anon, authenticated;
grant select on table public.sources to anon, authenticated;
grant select, insert, update on table public.updates to authenticated;

drop policy if exists "Admins can create sourced election updates" on public.updates;
create policy "Admins can create sourced election updates"
  on public.updates for insert to authenticated
  with check (
    public.is_election_admin()
    and status in ('draft','verified','published')
    and length(trim(headline)) between 8 and 180
    and length(trim(summary)) between 20 and 3000
    and verification_note is not null
    and length(trim(verification_note)) >= 8
    and (status <> 'published' or published_at is not null)
  );

drop policy if exists "Admins can edit sourced election updates" on public.updates;
create policy "Admins can edit sourced election updates"
  on public.updates for update to authenticated
  using (public.is_election_admin())
  with check (
    public.is_election_admin()
    and status in ('draft','verified','published','disputed','rejected')
    and length(trim(headline)) between 8 and 180
    and length(trim(summary)) between 20 and 3000
    and length(trim(verification_note)) >= 8
    and (status <> 'published' or published_at is not null)
  );

create table if not exists public.election_update_audit (
  id uuid primary key default gen_random_uuid(),
  update_id uuid not null references public.updates(id) on delete cascade,
  actor_id uuid not null references auth.users(id),
  action text not null check (action in ('created','changed')),
  old_status public.publication_status,
  new_status public.publication_status not null,
  headline text not null,
  source_id uuid not null references public.sources(id),
  changed_at timestamptz not null default now()
);
alter table public.election_update_audit enable row level security;
drop policy if exists "Admins can read election update audit" on public.election_update_audit;
create policy "Admins can read election update audit"
  on public.election_update_audit for select to authenticated
  using (public.is_election_admin());

create or replace function public.audit_election_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.election_update_audit
      (update_id, actor_id, action, old_status, new_status, headline, source_id)
    values (new.id, auth.uid(), 'created', null, new.status, new.headline, new.source_id);
    return new;
  end if;

  insert into public.election_update_audit
    (update_id, actor_id, action, old_status, new_status, headline, source_id)
  values (new.id, auth.uid(), 'changed', old.status, new.status, new.headline, new.source_id);
  return new;
end;
$$;

drop trigger if exists election_update_audit_trigger on public.updates;
create trigger election_update_audit_trigger
after insert or update on public.updates
for each row execute function public.audit_election_update();
