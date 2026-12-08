#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/two-ios-common.sh"

"$SCRIPT_DIR/boot-two-ios-sims.sh"

export DEVELOPER_DIR="${DEVELOPER_DIR:-/Applications/Xcode.app/Contents/Developer}"
IOS_DEVICE_A_NAME="${IOS_DEVICE_A_NAME:-iPhone 16}"
IOS_DEVICE_B_NAME="${IOS_DEVICE_B_NAME:-iPhone 16 Plus}"
DEVICE_A_ID="${IOS_DEVICE_A_ID:-66956C85-18BC-4673-937F-E8DFABFCE84D}"
DEVICE_B_ID="${IOS_DEVICE_B_ID:-7970837D-DA5F-480A-B144-7905FCBEC9AA}"
APP_BUNDLE_ID="${IOS_APP_BUNDLE_ID:-com.anonymous.nomadlingo-mobile}"

DEVICE_A_ID="$(two_ios_resolve_device_id "$DEVICE_A_ID" "$IOS_DEVICE_A_NAME")"
DEVICE_B_ID="$(two_ios_resolve_device_id "$DEVICE_B_ID" "$IOS_DEVICE_B_NAME")"

if [[ -z "$DEVICE_A_ID" || -z "$DEVICE_B_ID" ]]; then
  echo "Unable to resolve the expected iOS simulator pair." >&2
  echo "Run: pnpm --dir apps/mobile ios:two-device:status" >&2
  exit 1
fi

two_ios_require_app_installed "$DEVICE_A_ID" "$APP_BUNDLE_ID" "pnpm --dir apps/mobile ios:two-device:prepare"
two_ios_require_app_installed "$DEVICE_B_ID" "$APP_BUNDLE_ID" "pnpm --dir apps/mobile ios:two-device:prepare"

two_ios_print_provider_preflight
two_ios_print_exav_patch_preflight || true
echo "Starting Expo dev server (dev-client) with DEVELOPER_DIR=$DEVELOPER_DIR"
echo "Use this in another terminal to show profile status:"
echo "  pnpm --dir apps/mobile ios:two-device:status"
echo "If the app is missing on either simulator, rebuild first:"
echo "  pnpm --dir apps/mobile ios:two-device:prepare"
echo "Then open the dev client URL on both simulators:"
echo "  pnpm --dir apps/mobile ios:two-device:open"
if [[ -n "${TWO_IOS_RELEASE_BLOCKERS:-}" ]]; then
  echo "Managed release validation is currently blocked."
  echo "Resolve the preflight blockers above before treating any run as release-grade managed proof."
  echo "Until then, this path is only suitable for local fallback smoke or general development."
else
  echo "Managed release validation is preflight-ready."
fi

pnpm exec expo start --dev-client --clear
