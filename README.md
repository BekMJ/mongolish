<p align="center">
  <img src="apps/mobile/assets/icon.png" alt="Mongolish app icon" width="128" />
</p>

<h1 align="center">Mongolish</h1>

<p align="center">
  A mobile language-learning app for Mongolian and English learners, with guided onboarding, visual progress paths, lessons, account management, and App Store-ready privacy flows.
</p>

<p align="center">
  <a href="https://bekmj.github.io/nomadlingo-legal/privacy/">Privacy Policy</a>
</p>

## Screenshots

These screenshots are current product/evidence captures for the README. Capture fresh production screenshots before final App Store submission.

| Onboarding | Home | Learning Journey | Lesson |
| --- | --- | --- | --- |
| <img src="docs/screenshots/onboarding.png" alt="Mongolish onboarding screen" width="220" /> | <img src="docs/screenshots/home.png" alt="Mongolish home screen" width="220" /> | <img src="docs/screenshots/journey.png" alt="Mongolish learning journey screen" width="220" /> | <img src="docs/screenshots/lesson.png" alt="Mongolish lesson screen" width="220" /> |

## App Summary

Mongolish helps Mongolian speakers learn English and English speakers learn Mongolian through short, structured lessons. The app supports direction-specific onboarding, progress tracking, polished lesson UI, and a curriculum structure that can be expanded over time.

Current learning directions:

- Mongolian speakers learning English.
- English speakers learning Mongolian.
- Mongolian learning content can support Cyrillic and romanized forms as the curriculum is expanded.

## Core Features

- Direction-aware onboarding so learners choose the language path that fits them.
- Beginner placement flow that routes learners to an appropriate starting point.
- Visual learning journey with lesson nodes, progress states, and locked/unlocked progression.
- Lesson screens with card-based layouts, improved spacing, safe-area handling, and feedback states.
- Account sign up, sign in, guest mode, privacy links, and delete-account support.
- Supabase-backed managed auth/sync configuration with local/offline fallback behavior.

## Tech Stack

- Expo and React Native for the mobile app.
- TypeScript for app code.
- Supabase for managed auth, sync, and account deletion.
- EAS/Xcode for iOS builds and App Store submission.
- Maestro flows for repeatable mobile UI checks.

## Repository Layout

```text
apps/mobile/                         Expo React Native app
apps/mobile/assets/                  App icon, splash, and mobile assets
docs/screenshots/                    README screenshots
supabase/functions/delete-account/   Supabase Edge Function for account deletion
```

## Local Development

Install dependencies from the repository root:

```bash
pnpm install
```

Create or update the mobile environment file:

```bash
cp apps/mobile/.env.example apps/mobile/.env
```

Required public environment variables:

```bash
EXPO_PUBLIC_AUTH_MODE=managed
EXPO_PUBLIC_AUTH_BASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_AUTH_API_KEY=your-supabase-publishable-key
EXPO_PUBLIC_SYNC_MODE=managed
EXPO_PUBLIC_SYNC_BASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SYNC_API_KEY=your-supabase-publishable-key
EXPO_PUBLIC_SYNC_TRANSPORT_ENABLED=true
EXPO_PUBLIC_ACCOUNT_DELETION_URL=https://your-project.supabase.co/functions/v1/delete-account
EXPO_PUBLIC_PRIVACY_POLICY_URL=https://bekmj.github.io/nomadlingo-legal/privacy/
```

Do not commit `.env` files or private Supabase secrets.

Run the app in development:

```bash
pnpm --dir apps/mobile exec expo start
```

Install a development build on a connected iPhone:

```bash
pnpm --dir apps/mobile exec expo run:ios --device
```

For a standalone internal build that does not require Metro running on the Mac, use an EAS preview build:

```bash
pnpm --dir apps/mobile exec eas build --platform ios --profile preview
```

## Verification

Useful local checks before committing app changes:

```bash
pnpm --dir apps/mobile typecheck
pnpm --dir apps/mobile test
```

Use the saved Maestro flows for repeated device/simulator UI validation when changing onboarding, navigation, lesson flow, or account screens.

## App Store Preparation


- Product name: `Mongolish`.
- Privacy policy: https://bekmj.github.io/nomadlingo-legal/privacy/

Before review submission:

- Keep the Supabase project active.
- Confirm account deletion works through the deployed `delete-account` Edge Function.
- Confirm the privacy policy URL is set in the app environment and App Store Connect.
- Capture final App Store screenshots from the real iPhone build.
- Include guest/demo review notes so Apple can access the app.

## Notes

The public brand is `Mongolish`. Some internal identifiers may still use earlier `nomadlingo` names for continuity, including legal URLs, bundle identifiers, or migration-safe storage keys.
