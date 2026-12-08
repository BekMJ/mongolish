# Supabase Setup

This mobile app uses:

- Supabase Auth REST for email/password sign-up and sign-in
- Supabase PostgREST RPC for sync state pull, push, and guest-link merge
- Supabase Edge Function for App Store account deletion

## 1. Authentication settings

In the Supabase dashboard:

1. Open `Authentication` -> `Providers`.
2. Enable `Email`.
3. For local mobile validation, disable email confirmation.

The current sign-up flow expects Supabase to return a session immediately. If email confirmation stays enabled, sign-up will not hand the mobile app a usable session.

## 2. Sync schema

Open `SQL Editor` in Supabase and run:

- [`sync_schema.sql`](/Users/npl-weng/Code/NewProjectRepo/apps/mobile/supabase/sync_schema.sql)

That creates:

- `public.sync_state`
- row-level security policies
- RPC functions used by the mobile sync adapter
- shared personalization fields for signed-in recommendation parity

If you previously ran an older copy of [`sync_schema.sql`](/Users/npl-weng/Code/NewProjectRepo/apps/mobile/supabase/sync_schema.sql), run the latest file again. Phase 24 expands the schema with `personalization` state and updated RPC signatures.

## 3. Mobile env

Populate [`apps/mobile/.env`](/Users/npl-weng/Code/NewProjectRepo/apps/mobile/.env) from [`apps/mobile/.env.example`](/Users/npl-weng/Code/NewProjectRepo/apps/mobile/.env.example) with:

- `EXPO_PUBLIC_AUTH_BASE_URL=<your project URL>`
- `EXPO_PUBLIC_AUTH_API_KEY=<your Supabase publishable key>`
- `EXPO_PUBLIC_SYNC_BASE_URL=<your project URL>`
- `EXPO_PUBLIC_SYNC_API_KEY=<your Supabase publishable key>`
- `EXPO_PUBLIC_ACCOUNT_DELETION_URL=<your deployed delete-account function URL>`
- `EXPO_PUBLIC_PRIVACY_POLICY_URL=<your public privacy policy URL>`

Use the publishable key only. Do not place the database password or any service-role key in `EXPO_PUBLIC_*`.

## 4. Account deletion function

App Store builds that allow account creation must also allow users to initiate account deletion in the app. Deploy:

- [`functions/delete-account/index.ts`](/Users/npl-weng/Code/NewProjectRepo/apps/mobile/supabase/functions/delete-account/index.ts)

The function verifies the user's bearer token, deletes `public.sync_state` for that user, then deletes the Supabase Auth user with the server-side service-role key. The service-role key must only exist in Supabase function secrets, never in mobile env.

Example deployment:

```bash
supabase functions deploy delete-account
```

Then set:

```text
EXPO_PUBLIC_ACCOUNT_DELETION_URL=https://<project-ref>.functions.supabase.co/delete-account
```

For release-grade managed validation, also add a local operator marker after you rerun the latest schema and deploy the deletion function:

- `NOMADLINGO_SYNC_SCHEMA_VERIFIED_AT=<YYYY-MM-DD or ISO timestamp>`
- `NOMADLINGO_SYNC_SCHEMA_VERIFIED_REF=apps/mobile/supabase/sync_schema.sql`

This does not prove the remote schema by itself. It records that an operator intentionally reran and rechecked the current schema instead of trusting stale setup.

## 5. Run

Restart Metro after changing env:

```bash
pnpm --dir apps/mobile ios:two-device:start
pnpm --dir apps/mobile ios:two-device:open
```

Then sign up or sign in on both simulators with the same account and continue the current two-device runbook.

## 6. Phase 27 validation notes

- `pnpm --dir apps/mobile ios:two-device:status` now prints provider and local iOS patch preflight output.
- If the configured Supabase project URL does not resolve from this machine, signed-in managed validation will fail even if Metro and the simulators are healthy.
- The repo's Phase 27 Maestro smoke harness can fall back to mock auth for local UI smoke coverage, but that is not the same as real managed-provider parity evidence.
- The local simulator install path still depends on the EXAV compatibility patch in [`EXAV-prefix.pch`](/Users/npl-weng/Code/NewProjectRepo/apps/mobile/ios/Pods/Target%20Support%20Files/EXAV/EXAV-prefix.pch), but the repo now owns the expected contents in [`apps/mobile/scripts/patches/EXAV-prefix.pch`](/Users/npl-weng/Code/NewProjectRepo/apps/mobile/scripts/patches/EXAV-prefix.pch). `ios:two-device:install` will reapply that template after `pod install` if the Pod target file was regenerated.

## 7. Phase 28 managed release preflight

Treat `pnpm --dir apps/mobile ios:two-device:status` as the first release gate, not a casual diagnostic.

Managed validation is only considered ready when all of the following are true:

- auth mode is `managed`
- sync mode is `managed`
- both configured hosts resolve from this machine
- `NOMADLINGO_SYNC_SCHEMA_VERIFIED_AT` is present after rerunning the latest schema

Expected verdicts:

- `Managed release preflight: READY`
  - Continue to managed auth/sync validation and later release phases.
- `Managed release preflight: BLOCKED`
  - Do not treat any validation run as release-grade managed proof until the listed blockers are resolved.

Current known blocker from the last milestone:

- On 2026-04-08, `unjfkiofonsbhyxwehct.supabase.co` did not resolve locally, so the repo fell back to scripted local evidence for milestone closeout instead of claiming fresh managed-provider parity proof.

## 8. Phase 36 managed backend proof

Use the dedicated preflight before any release-grade managed auth/sync smoke:

```bash
apps/mobile/scripts/managed-release-preflight.sh
```

The script loads `apps/mobile/.env`, checks managed auth/sync mode, required managed Supabase URLs and publishable keys, host resolution, and the local schema verification marker. It prints one of:

- `Managed release preflight: READY`
  - Continue to the live managed smoke runbook.
- `Managed release preflight: BLOCKED`
  - Record the blockers and do not treat local/mock testing as managed backend proof.

Required local marker after rerunning or verifying the latest schema:

- `NOMADLINGO_SYNC_SCHEMA_VERIFIED_AT=<YYYY-MM-DD or ISO timestamp>`
- `NOMADLINGO_SYNC_SCHEMA_VERIFIED_REF=apps/mobile/supabase/sync_schema.sql`

Store Phase 36 evidence under `.planning/phases/36-managed-backend-proof/evidence/`. Redact publishable keys in shared notes and never record service-role keys, direct database passwords, or connection strings.

Schema-specific proof lives in `.planning/phases/36-managed-backend-proof/36-SCHEMA-VERIFICATION.md`. If that runbook has not produced a schema marker, managed proof is blocked even when the Supabase host resolves.
