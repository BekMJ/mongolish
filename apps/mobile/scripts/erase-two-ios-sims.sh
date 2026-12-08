#!/usr/bin/env bash
set -euo pipefail

export DEVELOPER_DIR="${DEVELOPER_DIR:-/Applications/Xcode.app/Contents/Developer}"
IOS_DEVICE_A_NAME="${IOS_DEVICE_A_NAME:-iPhone 16}"
IOS_DEVICE_B_NAME="${IOS_DEVICE_B_NAME:-iPhone 16 Plus}"

resolve_device_id() {
  local device_name="$1"
  DEVELOPER_DIR="$DEVELOPER_DIR" xcrun simctl list devices \
    | sed -nE "s/^[[:space:]]*${device_name//\//\\/} \\(([A-F0-9-]+)\\) \\(([^)]+)\\)[[:space:]]*$/\1/p" \
    | tail -n 1
}

DEVICE_A_ID="$(resolve_device_id "$IOS_DEVICE_A_NAME")"
DEVICE_B_ID="$(resolve_device_id "$IOS_DEVICE_B_NAME")"

if [[ -z "$DEVICE_A_ID" || -z "$DEVICE_B_ID" ]]; then
  echo "Unable to resolve two iOS simulator profiles to erase." >&2
  echo "Requested: '$IOS_DEVICE_A_NAME' and '$IOS_DEVICE_B_NAME'" >&2
  exit 1
fi

DEVELOPER_DIR="$DEVELOPER_DIR" xcrun simctl shutdown "$DEVICE_A_ID" >/dev/null 2>&1 || true
DEVELOPER_DIR="$DEVELOPER_DIR" xcrun simctl shutdown "$DEVICE_B_ID" >/dev/null 2>&1 || true
DEVELOPER_DIR="$DEVELOPER_DIR" xcrun simctl erase "$DEVICE_A_ID"
DEVELOPER_DIR="$DEVELOPER_DIR" xcrun simctl erase "$DEVICE_B_ID"

echo "Erased simulators:"
echo "- Profile A: $IOS_DEVICE_A_NAME ($DEVICE_A_ID)"
echo "- Profile B: $IOS_DEVICE_B_NAME ($DEVICE_B_ID)"
