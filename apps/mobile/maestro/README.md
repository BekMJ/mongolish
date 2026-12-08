# Maestro Coverage

This directory contains repo-specific Maestro flows for the current mobile regression surface.

## Why this is custom

Official Maestro examples are useful as syntax references, but they are not a drop-in test suite for this app. Mongolish already exposes a dev automation bridge in development builds, so these flows use that bridge plus stable React Native `testID` selectors to keep setup deterministic and reduce flake.

## Current scope

`phase16/` covers the Lesson Experience Redesign regression surface:

- entry from Home and Curriculum into lesson objective
- full lesson journey across all seeded exercise types
- incorrect listen-select feedback and transcript reveal
- speaking fallback and retry/continue paths
- draft persistence, resume, and restart recovery
- completion return to the curriculum path

`phase18/` covers the curriculum provider-seam regression surface:

- deterministic guest/home reset through the dev automation bridge
- Home to Course Path navigation after provider extraction
- offline pack section visibility on the curriculum screen
- live lesson launch from Course Path into the lesson shell

`phase27/` covers the signed-in sync-fidelity smoke surface:

- deterministic same-account simulator prep through the dev automation bridge
- Home sync confidence visibility plus retry affordance smoke
- signed-in Course Path and lesson-entry smoke from the same account context
- reusable prep for later parity and relaunch validation

## Preconditions

Maestro assumes the iOS dev client is already installed and the app bundle is already loaded in Simulator.

Recommended setup:

```bash
pnpm --dir apps/mobile ios:two-device:start
pnpm --dir apps/mobile ios:two-device:open
```

Then run the suite:

```bash
pnpm --dir apps/mobile maestro:phase16
```

Or run an individual flow:

```bash
pnpm --dir apps/mobile maestro:phase16:journey
pnpm --dir apps/mobile maestro:phase16:resume
pnpm --dir apps/mobile maestro:phase16:restart
pnpm --dir apps/mobile maestro:phase18:smoke
pnpm --dir apps/mobile maestro:phase27:smoke
pnpm --dir apps/mobile maestro:phase27:parity
```

## How it stays deterministic

- State preparation is done by the existing `scripts/send-two-ios-dev-command.sh` wrapper before each flow.
- Maestro then drives only the user-facing UI from that known state.
- This avoids the flake I hit when relying on deep-link routing from inside Maestro itself on the iOS dev-client build.

## Notes

- The flows disable Maestro analytics through the package scripts because this machine does not currently have a writable `~/.maestro/analytics.json` bootstrap path.
- The flows target `com.anonymous.nomadlingo-mobile`.
- The wrapper defaults to simulator profile `a`. Override with `MAESTRO_DEVICE_TARGET=b` if needed.
- Phase 27 signed-in flows default to `phase27.sync@nomadlingo.dev`. Override with `PHASE27_TEST_EMAIL` and `PHASE27_TEST_PASSWORD` if you want a different validation account.
