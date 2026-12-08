#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
source "$SCRIPT_DIR/two-ios-common.sh"

export DEVELOPER_DIR="${DEVELOPER_DIR:-/Applications/Xcode.app/Contents/Developer}"
IOS_DEVICE_A_NAME="${IOS_DEVICE_A_NAME:-iPhone 16}"
IOS_DEVICE_B_NAME="${IOS_DEVICE_B_NAME:-iPhone 16 Plus}"
IOS_DEVICE_A_ID="${IOS_DEVICE_A_ID:-66956C85-18BC-4673-937F-E8DFABFCE84D}"
IOS_DEVICE_B_ID="${IOS_DEVICE_B_ID:-7970837D-DA5F-480A-B144-7905FCBEC9AA}"
APP_BUNDLE_ID="${IOS_APP_BUNDLE_ID:-com.anonymous.nomadlingo-mobile}"

resolve_device() {
  local preferred_id="$1"
  local fallback_name="$2"
  local resolved_id
  local resolved_state

  resolved_id="$(two_ios_resolve_device_id "$preferred_id" "$fallback_name")"
  if [[ -z "$resolved_id" ]]; then
    printf '\n'
    return
  fi

  resolved_state="$(two_ios_resolve_device_state "$resolved_id")"
  printf '%s|%s|%s\n' "$fallback_name" "$resolved_id" "$resolved_state"
}

DEVICE_A="$(resolve_device "$IOS_DEVICE_A_ID" "$IOS_DEVICE_A_NAME")"
DEVICE_B="$(resolve_device "$IOS_DEVICE_B_ID" "$IOS_DEVICE_B_NAME")"

if [[ -z "$DEVICE_A" || -z "$DEVICE_B" ]]; then
  echo "Unable to resolve two iOS simulator profiles." >&2
  echo "Requested: '$IOS_DEVICE_A_NAME' and '$IOS_DEVICE_B_NAME'" >&2
  exit 1
fi

DEVICE_A_ID="$(printf '%s' "$DEVICE_A" | cut -d'|' -f2)"
DEVICE_B_ID="$(printf '%s' "$DEVICE_B" | cut -d'|' -f2)"
DEVICE_A_STATE="$(printf '%s' "$DEVICE_A" | cut -d'|' -f3)"
DEVICE_B_STATE="$(printf '%s' "$DEVICE_B" | cut -d'|' -f3)"

echo "DEVELOPER_DIR=$DEVELOPER_DIR"
echo "Profile A: $IOS_DEVICE_A_NAME ($DEVICE_A_ID) state=$DEVICE_A_STATE"
echo "Profile B: $IOS_DEVICE_B_NAME ($DEVICE_B_ID) state=$DEVICE_B_STATE"
echo "Profile A app installed: $(two_ios_app_installed_on_device "$DEVICE_A_ID" "$APP_BUNDLE_ID" && echo yes || echo no)"
echo "Profile B app installed: $(two_ios_app_installed_on_device "$DEVICE_B_ID" "$APP_BUNDLE_ID" && echo yes || echo no)"
two_ios_print_provider_preflight
two_ios_print_exav_patch_preflight || true
if [[ -n "${TWO_IOS_RELEASE_BLOCKERS:-}" ]]; then
  echo "Release validation note: managed-provider validation is blocked until the items above are resolved."
fi
