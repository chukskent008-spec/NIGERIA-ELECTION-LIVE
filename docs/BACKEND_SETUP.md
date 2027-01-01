# Backend foundation

The first backend target is Supabase (Postgres + Row Level Security). This repository includes an initial schema migration at `supabase/migrations/0001_initial_schema.sql`.

## Data integrity rules

- Every public update references a source and stores its source URL and observation time.
- New reports start as `pending_review`; public clients can read only rows with status `published`.
- A result record distinguishes polling-unit/ward/LGA/state/national stage and separately records whether an authorised body formally declared it.
- IReV uploads are evidence/document references, not automatically official declarations.
- Turnout values are optional observations; no value should be calculated or displayed unless the source supplies the required denominator and numerator.
- Incident evidence is redacted before publication. Do not store voter names, phone numbers, voter-card numbers, biometrics or other personal voter data.
- Public mobile clients have read-only access. All ingestion and moderation must happen server-side using a protected service-role key.

## Setup (account owner action required)

1. Create a Supabase project.
2. Open its SQL Editor and run the migration file.
3. Keep the service-role key private. Never paste it into chat or commit it to GitHub.
4. Once the project URL and public anon key are available, add them as Expo public environment variables for read-only app access. The service-role key belongs only in a trusted server environment.
5. Do not enable public submissions until a moderation workflow and abuse controls are deployed.

## Current limitations

The migration is a database foundation, not a live INEC/IReV integration. No election feed is connected and no live data is being claimed. Source ingestion, administrator authentication, moderation screens, audit logging, rate limits and push notifications remain to be implemented.

## Citizen report intake (migration 0002)

After applying `0001_initial_schema.sql`, run `0002_citizen_report_intake.sql` in the Supabase SQL Editor.

- Reports are private submissions and are not part of the public updates feed.
- Only signed-in users can submit; anonymous submissions are deliberately disabled.
- A user can read only their own submissions. Users cannot edit or delete submissions after sending.
- Every submission starts as `pending_review`. Only a trusted moderation service can review it and create a separate public update after verification.
- Do not ask reporters for voter names, phone numbers, voter-card details, biometrics or exact home addresses. Do not expose raw evidence publicly.
- The app's citizen-report form must remain unavailable until Supabase authentication and server-side abuse controls are configured.

## Reporter authentication and app form

The mobile app uses Supabase email/password authentication. Session tokens are persisted with Expo SecureStore on the device. The citizen report tab is available only when the app has Supabase configuration and the user is signed in.

Before enabling this feature for public use in Supabase:

1. In Authentication settings, enable email confirmations.
2. Configure the project's allowed redirect/confirmation URL policy for the app and test the confirmation flow on a real Android build.
3. Set sensible email signup and password-attempt rate limits and enable CAPTCHA/bot protection if available for the project.
4. Do not disable RLS or add anonymous insert policies.
5. Review privacy and retention requirements before collecting real incident reports.

The app submits only category, state, optional LGA, description, consent and authenticated user ID. It does not upload photos or collect precise coordinates, voter identity details or phone numbers. A submission is private and starts in pending review. Admin moderation UI and trusted server-side publishing are not yet implemented.

## Administrator control room (migration 0003)

After applying migrations 0001 and 0002, run `0003_admin_moderation.sql`.

To provision the first reviewer, first create and confirm that person's account through the app. Then, as the project owner, use the Supabase SQL Editor to insert their exact Auth user UUID:

```sql
insert into public.election_admins (user_id, role, is_active)
values ('PASTE-CONFIRMED-AUTH-USER-UUID-HERE', 'administrator', true);
```

Find the UUID in Supabase Dashboard → Authentication → Users. Never use an email address in place of the UUID. Do not grant admin access to an account unless its owner is trusted and identity-checked.

The Control Room tab is visible in the app, but the database denies access unless the signed-in account has an active row in `election_admins`. Role assignment is deliberately unavailable from the mobile app. Moderation changes are audit-logged; submitted report content is immutable. Marking a report verified does not publish it. Public publication must remain a separate trusted workflow with source/corroboration checks and redaction.


## Official sources and admin publishing (migration 0005)

After applying migrations 0001–0004, run `supabase/migrations/0005_official_sources_and_admin_publishing.sql` in the Supabase SQL Editor.

This registers the official INEC website, INEC press releases, the 2027 election update hub and the INEC voter services portal. It grants public read access to active source records and gives only active election administrators permission to create/edit sourced updates. Each change is written to `election_update_audit`.

The mobile Control Room now includes a **Publish a verified official update** panel. It is shown only to accounts already provisioned in `election_admins`. Select a registered source, choose the information type and state, add the headline and summary, and explain the verification checks. Publishing is immediate, so use it only after a human has checked the original source.

The public website continues to show only rows with `status = 'published'`. This is a human-reviewed publishing workflow, not automatic INEC or IReV ingestion. Do not imply that the site monitors every source automatically.


## Public website reporting and admin-only sign-in (migration 0006)

After applying migrations 0001–0005, run `supabase/migrations/0006_public_website_reports.sql` in the Supabase SQL Editor.

- The public website does not require an account to browse or submit a private report.
- Anonymous visitors may insert a report only with a null reporter ID, consent set to true and status fixed to `pending_review`.
- Anonymous visitors receive no SELECT access to report records. Raw submissions remain private.
- Only signed-in users with an active `election_admins` record can view and review the report queue on the website.
- Admin review status and internal notes remain protected by the existing moderation policies and audit trigger.
- The Android app's existing account-based reporting is unchanged.

**Abuse protection:** Anonymous submission can attract spam. Before promoting the public report form for high-volume election-day use, add server-verified CAPTCHA/bot protection and rate limiting (for example, through a trusted Edge Function). Never expose a service-role key in the website.
