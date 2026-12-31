# Nigeria Election Live 2027

A free, independent, non-partisan Android-first election information app covering Nigeria's 36 states and the Federal Capital Territory.

## Development

- Expo SDK 54 / React Native
- Android APK builds through EAS
- Election information must be sourced, timestamped and clearly labelled by verification status.
- Official results, IReV uploads, media projections and unverified reports must never be conflated.
- Do not publish fabricated results, turnout figures or incident reports, or expose sensitive voter information.

## Run locally

```bash
npm install
npx expo start
```

## Build an Android APK

```bash
npm install -g eas-cli
eas build --platform android --profile preview
```

## Backend foundation

An initial Supabase/Postgres schema and setup guide are available:

- [Backend setup guide](docs/BACKEND_SETUP.md)
- [Database migration](supabase/migrations/0001_initial_schema.sql)

The schema uses Row Level Security. Public clients can read published information only; ingestion and moderation require a protected server-side service role. Do not put privileged keys in the app or repository.

## Current limitations

Live INEC/IReV data integrations, a trusted ingestion service, administrator authentication, moderation tooling and push notifications are not yet connected. The current app must not be treated as a live election feed. The first backend migration is a foundation and must be applied to a Supabase project before data access can work.

## Public website

A responsive public website lives in `web/`. It reads only published update records from Supabase using the project's publishable key; row-level security remains the authority for public access.

The `Deploy public website` GitHub Actions workflow publishes the `web/` folder to GitHub Pages. In repository Settings → Pages, select **GitHub Actions** as the build and deployment source. The workflow uses the existing repository secrets `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. The publishable key is intended for public clients; never put the Supabase secret/service-role key in the website.

Website deployment: after the first successful workflow, GitHub Pages provides the public URL in the workflow deployment environment. The website is a read-only public information portal; citizen submissions and administrator review remain in the authenticated app until a separate secure web workflow is built.
