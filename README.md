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

Live election data integrations and backend services are not yet connected. The current interface is a starter prototype and does not report live election information.
