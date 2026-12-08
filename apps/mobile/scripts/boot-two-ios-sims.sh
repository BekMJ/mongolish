#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
source "$SCRIPT_DIR/two-ios-common.sh"

export DEVELOPER_DIR="${DEVELOPER_DIR:-/Applications/Xcode.app/Contents/Developer}"
IOS_DEVICE_A_NAME="${IOS_DEVICE_A_NAME:-iPhone 16}"
IOS_DEVICE_B_NAME="${IOS_DEVICE_B_NAME:-iPhone 16 Plus}"
IOS_DEVICE_A_ID="${IOS_DEVICE_A_ID:-66956C85-18BC-4673-937F-E8DFABFCE84D}"
IOS_DEVICE_B_ID="${IOS_DEVICE_B_ID:-7970837D-DA5F-480A-B144-7905FCBEC9AA}"
BOOT_WAIT_ATTEMPTS="${IOS_BOOT_WAIT_ATTEMPTS:-60}"
BOOT_WAIT_INTERVAL_SECONDS="${IOS_BOOT_WAIT_INTERVAL_SECONDS:-1}"

wait_for_boot() {
  local device_id="$1"
  local device_name="$2"
  local state=""

  for _attempt in $(seq 1 "$BOOT_WAIT_ATTEMPTS"); do
    state="$(two_ios_resolve_device_state "$device_id")"
    if [[ "$state" == "Booted" ]]; then
      return 0
    fi

    sleep "$BOOT_WAIT_INTERVAL_SECONDS"
  done

  echo "Timed out waiting for simulator boot: $device_name ($device_id), last_state=${state:-unknown}" >&2
  return 1
}

DEVICE_A_ID="$(two_ios_resolve_device_id "$IOS_DEVICE_A_ID" "$IOS_DEVICE_A_NAME")"
DEVICE_B_ID="$(two_ios_resolve_device_id "$IOS_DEVICE_B_ID" "$IOS_DEVICE_B_NAME")"

if [[ -z "$DEVICE_A_ID" || -z "$DEVICE_B_ID" ]]; then
  echo "Unable to resolve two iOS simulator profiles." >&2
  echo "Requested: '$IOS_DEVICE_A_NAME' and '$IOS_DEVICE_B_NAME'" >&2
  exit 1
fi

DEVELOPER_DIR="$DEVELOPER_DIR" open -a Simulator
DEVELOPER_DIR="$DEVELOPER_DIR" xcrun simctl boot "$DEVICE_A_ID" >/dev/null 2>&1 || true
DEVELOPER_DIR="$DEVELOPER_DIR" xcrun simctl boot "$DEVICE_B_ID" >/dev/null 2>&1 || true
wait_for_boot "$DEVICE_A_ID" "$IOS_DEVICE_A_NAME"
wait_for_boot "$DEVICE_B_ID" "$IOS_DEVICE_B_NAME"

echo "Booted simulators:"
echo "- Profile A: $IOS_DEVICE_A_NAME ($DEVICE_A_ID)"
echo "- Profile B: $IOS_DEVICE_B_NAME ($DEVICE_B_ID)"
DEVELOPER_DIR="$DEVELOPER_DIR" xcrun simctl list devices | grep -E "$DEVICE_A_ID|$DEVICE_B_ID"
