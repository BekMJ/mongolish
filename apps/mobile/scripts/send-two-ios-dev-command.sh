#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
source "$SCRIPT_DIR/two-ios-common.sh"

export DEVELOPER_DIR="${DEVELOPER_DIR:-/Applications/Xcode.app/Contents/Developer}"
IOS_DEVICE_A_NAME="${IOS_DEVICE_A_NAME:-iPhone 16}"
IOS_DEVICE_B_NAME="${IOS_DEVICE_B_NAME:-iPhone 16 Plus}"
DEVICE_A_ID="${IOS_DEVICE_A_ID:-66956C85-18BC-4673-937F-E8DFABFCE84D}"
DEVICE_B_ID="${IOS_DEVICE_B_ID:-7970837D-DA5F-480A-B144-7905FCBEC9AA}"
APP_BUNDLE_ID="${IOS_APP_BUNDLE_ID:-com.anonymous.nomadlingo-mobile}"
APP_SCHEME="${IOS_APP_SCHEME:-exp+nomadlingo-mobile}"
COMMAND_SETTLE_SECONDS="${IOS_COMMAND_SETTLE_SECONDS:-2}"

DEVICE_A_ID="$(two_ios_resolve_device_id "$DEVICE_A_ID" "$IOS_DEVICE_A_NAME")"
DEVICE_B_ID="$(two_ios_resolve_device_id "$DEVICE_B_ID" "$IOS_DEVICE_B_NAME")"

device_target=""
json_payload=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --device)
      device_target="${2:-}"
      shift 2
      ;;
    --json)
      json_payload="${2:-}"
      shift 2
      ;;
    *)
      echo "Unknown argument: $1" >&2
      exit 1
      ;;
  esac
done

if [[ -z "$device_target" || -z "$json_payload" ]]; then
  echo "Usage: $0 --device <a|b|both|device-id> --json '<payload>'" >&2
  exit 1
fi

case "$device_target" in
  a|A)
    device_ids=("$DEVICE_A_ID")
    ;;
  b|B)
    device_ids=("$DEVICE_B_ID")
    ;;
  both|BOTH)
    device_ids=("$DEVICE_A_ID" "$DEVICE_B_ID")
    ;;
  *)
    device_ids=("$device_target")
    ;;
esac

encoded_payload="$(node -e 'process.stdout.write(encodeURIComponent(process.argv[1]))' "$json_payload")"
command_url="${APP_SCHEME}://dev-automation?payload=${encoded_payload}"

for device_id in "${device_ids[@]}"; do
  echo "Dispatching dev command to ${device_id}"
  DEVELOPER_DIR="$DEVELOPER_DIR" xcrun simctl openurl "$device_id" "$command_url"
  sleep "$COMMAND_SETTLE_SECONDS"
  DEVELOPER_DIR="$DEVELOPER_DIR" xcrun simctl launch "$device_id" "$APP_BUNDLE_ID" >/dev/null 2>&1 || true
done

echo "Done."
