# Supabase app connection

The app uses the Supabase JavaScript client with Expo public environment variables.

## Configure locally

1. Copy `.env.example` to `.env`.
2. Set `EXPO_PUBLIC_SUPABASE_URL` to the project URL (without `/rest/v1/`).
3. Set `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the Supabase publishable key.
4. Run `npm install` and then `npx expo start -c`.

## Configure EAS builds

Add the same two values as EAS environment variables for the build environment. Do not commit `.env` or place a secret/service-role key in the mobile app. Values prefixed with `EXPO_PUBLIC_` are bundled into the app and must be treated as public.

## Security

The mobile client must use only the publishable key. Row Level Security and table policies remain the access boundary. All privileged writes, moderation, and service-role operations must run on a trusted server, never in the app.

The app is not considered connected until these environment variables are configured and a read-only integration is implemented and tested.
