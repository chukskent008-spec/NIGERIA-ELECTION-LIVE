-- Allow public, anonymous website visitors to submit private reports.
-- Raw submissions remain inaccessible to anon/public roles; only authorised admins can review them.
alter table public.citizen_report_submissions
  alter column reporter_id drop not null;

grant insert (category, state_name, lga_name, description, observed_at, consent_to_review, status)
  on public.citizen_report_submissions to anon;

create policy "Public visitors can submit private pending reports"
  on public.citizen_report_submissions
  for insert to anon
  with check (
    reporter_id is null
    and status = 'pending_review'
    and consent_to_review = true
    and reviewed_at is null
    and reviewed_by is null
  );
