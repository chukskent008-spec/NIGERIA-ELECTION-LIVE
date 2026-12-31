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
