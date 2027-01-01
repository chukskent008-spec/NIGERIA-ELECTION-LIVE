-- Grant the authenticated role the SQL privileges needed by the admin review UI.
-- Row-level security still restricts reads and updates to active election admins.
grant select on table public.citizen_report_submissions to authenticated;
grant update (status, reviewer_note)
  on table public.citizen_report_submissions to authenticated;
