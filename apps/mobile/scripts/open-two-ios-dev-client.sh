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
# This helper targets the iOS simulator pair. Keeping Metro on its default host mode
# makes the packager reachable on IPv4 loopback, which matches the bundle URL requests
# emitted by the development build on this machine.
DEV_SERVER_URL="${IOS_DEV_SERVER_URL:-http://127.0.0.1:8081}"
APP_SCHEME="${IOS_APP_SCHEME:-exp+nomadlingo-mobile}"
DEV_SERVER_WAIT_ATTEMPTS="${IOS_DEV_SERVER_WAIT_ATTEMPTS:-30}"
DEV_SERVER_WAIT_INTERVAL_SECONDS="${IOS_DEV_SERVER_WAIT_INTERVAL_SECONDS:-1}"
APP_OPEN_SETTLE_SECONDS="${IOS_APP_OPEN_SETTLE_SECONDS:-5}"
APP_FOREGROUND_RETRY_SECONDS="${IOS_APP_FOREGROUND_RETRY_SECONDS:-2}"
AUTO_DISMISS_DEV_CLIENT_INTRO="${IOS_AUTO_DISMISS_DEV_CLIENT_INTRO:-true}"
INTRO_DISMISS_SETTLE_SECONDS="${IOS_INTRO_DISMISS_SETTLE_SECONDS:-1}"
APP_OPENURL_TIMEOUT_SECONDS="${IOS_OPENURL_TIMEOUT_SECONDS:-15}"

dismiss_dev_client_intro() {
  if [[ "$AUTO_DISMISS_DEV_CLIENT_INTRO" != "true" ]]; then
    return 0
  fi

  osascript \
    -e 'tell application "Simulator" to activate' \
    -e 'tell application "System Events" to key code 36' \
    >/dev/null 2>&1 || true

  sleep "$INTRO_DISMISS_SETTLE_SECONDS"
}

open_deeplink_with_timeout() {
  local device_id="$1"
  local deeplink="$2"
  local log_file
  log_file="$(mktemp -t phase27-openurl)"

  (
    DEVELOPER_DIR="$DEVELOPER_DIR" xcrun simctl openurl "$device_id" "$deeplink"
  ) >"$log_file" 2>&1 &
  local open_pid=$!
  local completed="false"
  local exit_code=0

  for _attempt in $(seq 1 "$APP_OPENURL_TIMEOUT_SECONDS"); do
    if ! kill -0 "$open_pid" >/dev/null 2>&1; then
      completed="true"
      if ! wait "$open_pid"; then
        exit_code=$?
      fi
      break
    fi

    sleep 1
  done

  if [[ "$completed" != "true" ]]; then
    kill "$open_pid" >/dev/null 2>&1 || true
    wait "$open_pid" >/dev/null 2>&1 || true
    echo "Warning: simctl openurl timed out for $device_id; continuing with foreground fallback." >&2
    rm -f "$log_file"
    return 124
  fi

  if [[ "$exit_code" -ne 0 ]]; then
    echo "Warning: simctl openurl failed for $device_id" >&2
    cat "$log_file" >&2
    rm -f "$log_file"
    return "$exit_code"
  fi

  rm -f "$log_file"
  return 0
}

DEVICE_A_ID="$(two_ios_resolve_device_id "$DEVICE_A_ID" "$IOS_DEVICE_A_NAME")"
DEVICE_B_ID="$(two_ios_resolve_device_id "$DEVICE_B_ID" "$IOS_DEVICE_B_NAME")"

if [[ -z "$DEVICE_A_ID" ]]; then
  echo "Device A not found: $IOS_DEVICE_A_NAME" >&2
  exit 1
fi

if [[ -z "$DEVICE_B_ID" ]]; then
  echo "Device B not found: $IOS_DEVICE_B_NAME" >&2
  exit 1
fi

bash "$SCRIPT_DIR/boot-two-ios-sims.sh" >/dev/null
two_ios_print_provider_preflight
if [[ -n "${TWO_IOS_RELEASE_BLOCKERS:-}" ]]; then
  echo "Managed release validation remains blocked; continuing only for local smoke or setup verification." >&2
fi

echo "Waiting for Expo dev server: $DEV_SERVER_URL"

dev_server_ready="false"
for _attempt in $(seq 1 "$DEV_SERVER_WAIT_ATTEMPTS"); do
  if curl --fail --silent --output /dev/null --max-time 2 "$DEV_SERVER_URL"; then
    dev_server_ready="true"
    break
  fi

  sleep "$DEV_SERVER_WAIT_INTERVAL_SECONDS"
done

if [[ "$dev_server_ready" != "true" ]]; then
  echo "Expo dev server did not become reachable at $DEV_SERVER_URL" >&2
  exit 1
fi

ENCODED_URL="$(node -e 'process.stdout.write(encodeURIComponent(process.argv[1]))' "$DEV_SERVER_URL")"
DEEPLINK="${APP_SCHEME}://expo-development-client/?url=${ENCODED_URL}"

echo "Opening dev client URL on both simulators:"
echo "  $DEEPLINK"

for device_id in "$DEVICE_A_ID" "$DEVICE_B_ID"; do
  two_ios_require_app_installed "$device_id" "$APP_BUNDLE_ID" "pnpm --dir apps/mobile ios:two-device:prepare"

  DEVELOPER_DIR="$DEVELOPER_DIR" xcrun simctl terminate "$device_id" "$APP_BUNDLE_ID" >/dev/null 2>&1 || true
  open_deeplink_with_timeout "$device_id" "$DEEPLINK" || true
  sleep "$APP_OPEN_SETTLE_SECONDS"
  DEVELOPER_DIR="$DEVELOPER_DIR" xcrun simctl launch "$device_id" "$APP_BUNDLE_ID" >/dev/null 2>&1 || true
  sleep "$APP_FOREGROUND_RETRY_SECONDS"
  dismiss_dev_client_intro
done

echo "Done."
