-- Allow only authorised admins to create and maintain election event records.
-- Candidate/result writes remain protected by the admin-only policies from 0009.
grant select on public.election_events to anon, authenticated;
grant insert, update on public.election_events to authenticated;
drop policy if exists "Admins manage election events" on public.election_events;
create policy "Admins manage election events"
  on public.election_events for all to authenticated
  using (public.is_election_admin()) with check (public.is_election_admin());

-- Keep a tamper-evident history of edits to candidate polling-unit result rows.
create table if not exists public.polling_unit_result_audit (
  id uuid primary key default gen_random_uuid(),
  result_id uuid not null,
  action text not null check (action in ('INSERT','UPDATE','DELETE')),
  old_record jsonb,
  new_record jsonb,
  changed_by uuid,
  changed_at timestamptz not null default now()
);
alter table public.polling_unit_result_audit enable row level security;
revoke all on public.polling_unit_result_audit from anon, authenticated;
grant select on public.polling_unit_result_audit to authenticated;
drop policy if exists "Admins read polling result audit" on public.polling_unit_result_audit;
create policy "Admins read polling result audit"
  on public.polling_unit_result_audit for select to authenticated
  using (public.is_election_admin());

create or replace function public.audit_polling_unit_candidate_result()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if tg_op='INSERT' then
    insert into public.polling_unit_result_audit(result_id,action,new_record,changed_by)
    values(new.id,'INSERT',to_jsonb(new),auth.uid());
    return new;
  elsif tg_op='UPDATE' then
    insert into public.polling_unit_result_audit(result_id,action,old_record,new_record,changed_by)
    values(new.id,'UPDATE',to_jsonb(old),to_jsonb(new),auth.uid());
    return new;
  else
    insert into public.polling_unit_result_audit(result_id,action,old_record,changed_by)
    values(old.id,'DELETE',to_jsonb(old),auth.uid());
    return old;
  end if;
end $$;
drop trigger if exists polling_unit_result_audit_trigger on public.polling_unit_candidate_results;
create trigger polling_unit_result_audit_trigger
after insert or update or delete on public.polling_unit_candidate_results
for each row execute function public.audit_polling_unit_candidate_result();
