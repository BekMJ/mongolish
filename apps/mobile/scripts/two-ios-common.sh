#!/usr/bin/env bash

TWO_IOS_SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
TWO_IOS_APP_DIR="$(cd "$TWO_IOS_SCRIPT_DIR/.." && pwd -P)"
TWO_IOS_ENV_FILE="${TWO_IOS_ENV_FILE:-$TWO_IOS_APP_DIR/.env}"
TWO_IOS_EXAV_PATCH_FILE="${TWO_IOS_EXAV_PATCH_FILE:-$TWO_IOS_APP_DIR/ios/Pods/Target Support Files/EXAV/EXAV-prefix.pch}"
TWO_IOS_EXAV_PATCH_TEMPLATE="${TWO_IOS_EXAV_PATCH_TEMPLATE:-$TWO_IOS_SCRIPT_DIR/patches/EXAV-prefix.pch}"

two_ios_append_blocker() {
  local blocker="$1"
  if [[ -z "${TWO_IOS_RELEASE_BLOCKERS:-}" ]]; then
    TWO_IOS_RELEASE_BLOCKERS="$blocker"
  else
    TWO_IOS_RELEASE_BLOCKERS+=$'\n'"$blocker"
  fi
}

two_ios_load_mobile_env() {
  if [[ -f "$TWO_IOS_ENV_FILE" ]]; then
    set -a
    # shellcheck disable=SC1090
    source "$TWO_IOS_ENV_FILE"
    set +a
  fi
}

two_ios_resolve_device_id_by_name() {
  local device_name="$1"
  DEVELOPER_DIR="$DEVELOPER_DIR" xcrun simctl list devices available \
    | sed -nE "s/^[[:space:]]*${device_name//\//\\/} \\(([A-F0-9-]+)\\) \\(([^)]+)\\)[[:space:]]*$/\1/p" \
    | tail -n 1
}

two_ios_resolve_device_id() {
  local preferred_id="$1"
  local fallback_name="$2"
  if DEVELOPER_DIR="$DEVELOPER_DIR" xcrun simctl list devices | grep -q "$preferred_id"; then
    printf '%s\n' "$preferred_id"
    return
  fi
  two_ios_resolve_device_id_by_name "$fallback_name"
}

two_ios_resolve_device_state() {
  local device_id="$1"
  DEVELOPER_DIR="$DEVELOPER_DIR" xcrun simctl list devices \
    | sed -nE "s/^[[:space:]]*.*\\(${device_id}\\) \\(([^)]+)\\)[[:space:]]*$/\\1/p" \
    | tail -n 1
}

two_ios_extract_url_host() {
  local raw_url="$1"
  node -e 'const raw = process.argv[1]; try { process.stdout.write(new URL(raw).hostname); } catch { process.exit(1); }' "$raw_url"
}

two_ios_url_host_resolves() {
  local host="$1"
  node -e 'const dns = require("node:dns").promises; dns.lookup(process.argv[1]).then(() => process.exit(0)).catch(() => process.exit(1));' "$host"
}

two_ios_print_provider_preflight() {
  two_ios_load_mobile_env

  TWO_IOS_RELEASE_BLOCKERS=""
  local auth_mode="${EXPO_PUBLIC_AUTH_MODE:-mock}"
  local sync_mode="${EXPO_PUBLIC_SYNC_MODE:-mock}"
  local auth_base_url="${EXPO_PUBLIC_AUTH_BASE_URL:-}"
  local sync_base_url="${EXPO_PUBLIC_SYNC_BASE_URL:-}"
  local auth_api_key="${EXPO_PUBLIC_AUTH_API_KEY:-}"
  local sync_api_key="${EXPO_PUBLIC_SYNC_API_KEY:-}"
  local schema_verified_at="${NOMADLINGO_SYNC_SCHEMA_VERIFIED_AT:-}"
  local schema_verified_ref="${NOMADLINGO_SYNC_SCHEMA_VERIFIED_REF:-}"

  echo "Provider preflight:"
  echo "- env file: $TWO_IOS_ENV_FILE"
  echo "- auth mode: $auth_mode"
  echo "- sync mode: $sync_mode"

  if [[ "$auth_mode" == "managed" ]]; then
    if [[ -z "$auth_base_url" || -z "$auth_api_key" ]]; then
      echo "- auth provider: WARN missing EXPO_PUBLIC_AUTH_BASE_URL or EXPO_PUBLIC_AUTH_API_KEY"
      two_ios_append_blocker "missing auth base URL or publishable key"
    else
      local auth_host
      if auth_host="$(two_ios_extract_url_host "$auth_base_url" 2>/dev/null)"; then
        if two_ios_url_host_resolves "$auth_host"; then
          echo "- auth provider: OK host resolves ($auth_host)"
        else
          echo "- auth provider: WARN host does not resolve ($auth_host)"
          two_ios_append_blocker "auth host does not resolve ($auth_host)"
        fi
      else
        echo "- auth provider: WARN invalid EXPO_PUBLIC_AUTH_BASE_URL"
        two_ios_append_blocker "invalid auth base URL"
      fi
    fi
  else
    echo "- auth provider: mock mode"
    two_ios_append_blocker "auth mode is '$auth_mode' instead of managed"
  fi

  if [[ "$sync_mode" == "managed" ]]; then
    if [[ -z "$sync_base_url" || -z "$sync_api_key" ]]; then
      echo "- sync provider: WARN missing EXPO_PUBLIC_SYNC_BASE_URL or EXPO_PUBLIC_SYNC_API_KEY"
      two_ios_append_blocker "missing sync base URL or publishable key"
    else
      local sync_host
      if sync_host="$(two_ios_extract_url_host "$sync_base_url" 2>/dev/null)"; then
        if two_ios_url_host_resolves "$sync_host"; then
          echo "- sync provider: OK host resolves ($sync_host)"
        else
          echo "- sync provider: WARN host does not resolve ($sync_host)"
          two_ios_append_blocker "sync host does not resolve ($sync_host)"
        fi
      else
        echo "- sync provider: WARN invalid EXPO_PUBLIC_SYNC_BASE_URL"
        two_ios_append_blocker "invalid sync base URL"
      fi
    fi
  else
    echo "- sync provider: mock mode"
    two_ios_append_blocker "sync mode is '$sync_mode' instead of managed"
  fi

  if [[ -n "$schema_verified_at" ]]; then
    if [[ -n "$schema_verified_ref" ]]; then
      echo "- sync schema verification: OPERATOR VERIFIED at $schema_verified_at ($schema_verified_ref)"
    else
      echo "- sync schema verification: OPERATOR VERIFIED at $schema_verified_at"
    fi
  else
    echo "- sync schema verification: WARN missing NOMADLINGO_SYNC_SCHEMA_VERIFIED_AT"
    two_ios_append_blocker "sync schema has not been operator-verified for the current environment"
  fi

  if [[ -z "${TWO_IOS_RELEASE_BLOCKERS:-}" ]]; then
    echo "Managed release preflight: READY"
  else
    echo "Managed release preflight: BLOCKED"
    while IFS= read -r blocker; do
      [[ -n "$blocker" ]] && echo "  - $blocker"
    done <<< "$TWO_IOS_RELEASE_BLOCKERS"
  fi
}

two_ios_exav_patch_template_ready() {
  [[ -f "$TWO_IOS_EXAV_PATCH_TEMPLATE" ]]
}

two_ios_exav_patch_ready() {
  two_ios_exav_patch_template_ready &&
    [[ -f "$TWO_IOS_EXAV_PATCH_FILE" ]] &&
    cmp -s "$TWO_IOS_EXAV_PATCH_TEMPLATE" "$TWO_IOS_EXAV_PATCH_FILE"
}

two_ios_apply_exav_patch() {
  if ! two_ios_exav_patch_template_ready; then
    echo "Missing repo-owned EXAV patch template: $TWO_IOS_EXAV_PATCH_TEMPLATE" >&2
    return 1
  fi

  mkdir -p "$(dirname "$TWO_IOS_EXAV_PATCH_FILE")"
  cp "$TWO_IOS_EXAV_PATCH_TEMPLATE" "$TWO_IOS_EXAV_PATCH_FILE"
}

two_ios_print_exav_patch_preflight() {
  echo "EXAV patch preflight:"

  if ! two_ios_exav_patch_template_ready; then
    echo "- EXAV patch template: WARN missing repo-owned template at $TWO_IOS_EXAV_PATCH_TEMPLATE"
    return 1
  fi

  if two_ios_exav_patch_ready; then
    echo "- EXAV patch template: OK ($TWO_IOS_EXAV_PATCH_TEMPLATE)"
    echo "- EXAV prefix patch: OK ($TWO_IOS_EXAV_PATCH_FILE)"
    return 0
  fi

  echo "- EXAV patch template: OK ($TWO_IOS_EXAV_PATCH_TEMPLATE)"
  echo "- EXAV prefix patch: WARN target differs from repo-owned template ($TWO_IOS_EXAV_PATCH_FILE)"
  return 1
}

two_ios_app_installed_on_device() {
  local device_id="$1"
  local bundle_id="$2"
  DEVELOPER_DIR="$DEVELOPER_DIR" xcrun simctl get_app_container "$device_id" "$bundle_id" >/dev/null 2>&1
}

two_ios_require_app_installed() {
  local device_id="$1"
  local bundle_id="$2"
  local install_hint="${3:-pnpm --dir apps/mobile ios:two-device:prepare}"

  if two_ios_app_installed_on_device "$device_id" "$bundle_id"; then
    return 0
  fi

  echo "App bundle is not installed on simulator $device_id." >&2
  echo "Run: $install_hint" >&2
  return 1
}
