#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
source "$SCRIPT_DIR/two-ios-common.sh"
APP_DIR="$(cd "$SCRIPT_DIR/.." && pwd -P)"
IOS_DIR="$APP_DIR/ios"

export DEVELOPER_DIR="${DEVELOPER_DIR:-/Applications/Xcode.app/Contents/Developer}"
IOS_DEVICE_A_NAME="${IOS_DEVICE_A_NAME:-iPhone 16}"
IOS_DEVICE_B_NAME="${IOS_DEVICE_B_NAME:-iPhone 16 Plus}"
DEVICE_A_ID="${IOS_DEVICE_A_ID:-66956C85-18BC-4673-937F-E8DFABFCE84D}"
DEVICE_B_ID="${IOS_DEVICE_B_ID:-7970837D-DA5F-480A-B144-7905FCBEC9AA}"
BUNDLE_ID="${IOS_BUNDLE_ID:-com.anonymous.nomadlingo-mobile}"
DERIVED_DATA_PATH="$IOS_DIR/build/two-device-install"
APP_PATH="$DERIVED_DATA_PATH/Build/Products/Debug-iphonesimulator/NomadLingo.app"
PODFILE_LOCK="$IOS_DIR/Podfile.lock"
MANIFEST_LOCK="$IOS_DIR/Pods/Manifest.lock"
PODS_PROJECT="$IOS_DIR/Pods/Pods.xcodeproj/project.pbxproj"
REACT_CODEGEN_DIR="$IOS_DIR/build/generated/ios/ReactCodegen"
REACT_APP_DEPENDENCY_PROVIDER_DIR="$IOS_DIR/build/generated/ios/ReactAppDependencyProvider"
HOST_ARCH="$(uname -m)"

DEVICE_A_ID="$(two_ios_resolve_device_id "$DEVICE_A_ID" "$IOS_DEVICE_A_NAME")"
DEVICE_B_ID="$(two_ios_resolve_device_id "$DEVICE_B_ID" "$IOS_DEVICE_B_NAME")"

boot_simulator() {
  local device_id="$1"
  DEVELOPER_DIR="$DEVELOPER_DIR" xcrun simctl boot "$device_id" >/dev/null 2>&1 || true
  DEVELOPER_DIR="$DEVELOPER_DIR" xcrun simctl bootstatus "$device_id" -b >/dev/null
}

restore_generated_if_available() {
  if [[ -d "$IOS_DIR/build/generated" ]]; then
    return
  fi

  local latest_stale
  latest_stale="$(ls -1dt "$IOS_DIR"/build/generated.stale.* 2>/dev/null | head -n 1 || true)"
  if [[ -n "$latest_stale" ]]; then
    echo "Restoring generated iOS artifacts from: $latest_stale"
    mv "$latest_stale" "$IOS_DIR/build/generated"
  fi
}

remove_dir_with_retries() {
  local target_dir="$1"
  local attempts="${2:-5}"
  local attempt=1

  while (( attempt <= attempts )); do
    rm -rf "$target_dir" 2>/dev/null || true
    if [[ ! -e "$target_dir" ]]; then
      return 0
    fi

    sleep 1
    (( attempt++ ))
  done

  echo "Failed to remove $target_dir after $attempts attempts." >&2
  return 1
}

lockfiles_match() {
  if cmp -s "$PODFILE_LOCK" "$MANIFEST_LOCK" 2>/dev/null; then
    return 0
  fi

  # Some environments intermittently fail `cmp` despite readable files.
  diff -q "$PODFILE_LOCK" "$MANIFEST_LOCK" >/dev/null 2>&1
}

pods_are_synced() {
  [[ -f "$PODFILE_LOCK" ]] &&
    [[ -f "$MANIFEST_LOCK" ]] &&
    [[ -f "$PODS_PROJECT" ]] &&
    lockfiles_match
}

echo "DEVELOPER_DIR=$DEVELOPER_DIR"
echo "Simulator A: $DEVICE_A_ID"
echo "Simulator B: $DEVICE_B_ID"
echo "Host architecture: $HOST_ARCH"
two_ios_print_provider_preflight
two_ios_print_exav_patch_preflight || true

DEVELOPER_DIR="$DEVELOPER_DIR" open -a Simulator
boot_simulator "$DEVICE_A_ID"
boot_simulator "$DEVICE_B_ID"

remove_dir_with_retries "$DERIVED_DATA_PATH"
restore_generated_if_available

(
  cd "$IOS_DIR"

  if pods_are_synced; then
    echo "Pods are already synchronized; skipping pod install."
  else
    if [[ -d "$IOS_DIR/build/generated" ]]; then
      mv "$IOS_DIR/build/generated" "$IOS_DIR/build/generated.stale.$(date +%s)"
    fi

    pod install
  fi

  if ! two_ios_exav_patch_ready; then
    echo "Reapplying repo-owned EXAV prefix patch from $TWO_IOS_EXAV_PATCH_TEMPLATE"
    two_ios_apply_exav_patch
  fi

  if ! two_ios_exav_patch_ready; then
    echo "Expected EXAV prefix patch does not match the repo-owned template." >&2
    echo "Check $TWO_IOS_EXAV_PATCH_TEMPLATE and $TWO_IOS_EXAV_PATCH_FILE before retrying ios:two-device:install." >&2
    exit 1
  fi

  build_destination="generic/platform=iOS Simulator"
  build_settings=(
    CODE_SIGNING_ALLOWED=NO
    CODE_SIGNING_REQUIRED=NO
    CODE_SIGN_IDENTITY=""
  )

  # Apple Silicon simulators only need the arm64 slice. Building a generic dual-arch
  # simulator product forces an x86_64 EXAV compile path that is already tracked as brittle
  # vendored debt in this workspace and is not required for the installed simulator pair.
  if [[ "$HOST_ARCH" == "arm64" ]]; then
    build_destination="platform=iOS Simulator,id=$DEVICE_A_ID"
    build_settings+=(
      ONLY_ACTIVE_ARCH=YES
      ARCHS=arm64
      EXCLUDED_ARCHS=x86_64
    )
  fi

  xcodebuild \
    -workspace NomadLingo.xcworkspace \
    -scheme NomadLingo \
    -configuration Debug \
    -sdk iphonesimulator \
    -destination "$build_destination" \
    -derivedDataPath "$DERIVED_DATA_PATH" \
    "${build_settings[@]}" \
    build
)

if [[ ! -f "$APP_PATH/NomadLingo" ]]; then
  echo "Built app is incomplete or missing at $APP_PATH" >&2
  exit 1
fi

for device_id in "$DEVICE_A_ID" "$DEVICE_B_ID"; do
  DEVELOPER_DIR="$DEVELOPER_DIR" xcrun simctl uninstall "$device_id" "$BUNDLE_ID" >/dev/null 2>&1 || true
  DEVELOPER_DIR="$DEVELOPER_DIR" xcrun simctl install "$device_id" "$APP_PATH"
done

echo "Installed NomadLingo on both simulators."
echo "App path: $APP_PATH"
echo "Release-prep path:"
echo "  pnpm --dir apps/mobile ios:two-device:prepare"
echo "Next: start Metro and open dev-client URL:"
echo "  pnpm --dir apps/mobile ios:two-device:start"
echo "  pnpm --dir apps/mobile ios:two-device:open"
