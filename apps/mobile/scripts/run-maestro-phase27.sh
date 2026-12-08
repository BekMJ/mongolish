#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
FLOW_SET="${1:-all}"
DEVICE_TARGET="${MAESTRO_DEVICE_TARGET:-a}"
SIGN_IN_DEVICE_TARGET="${PHASE27_SIGN_IN_DEVICE_TARGET:-both}"
PHASE27_TEST_EMAIL="${PHASE27_TEST_EMAIL:-phase27.sync@nomadlingo.dev}"
PHASE27_TEST_PASSWORD="${PHASE27_TEST_PASSWORD:?Set PHASE27_TEST_PASSWORD to the validation account password}"

export MAESTRO_CLI_NO_ANALYTICS=1
export MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED=true
export MAESTRO_DRIVER_STARTUP_TIMEOUT="${MAESTRO_DRIVER_STARTUP_TIMEOUT:-120000}"

send_dev_command() {
  local payload="$1"
  local target="${2:-$DEVICE_TARGET}"
  local unique_payload
  unique_payload="$(node -e '
    const payload = JSON.parse(process.argv[1]);
    const suffix = `${Date.now()}-${Math.floor(Math.random() * 100000)}`;
    payload.id = typeof payload.id === "string" ? `${payload.id}-${suffix}` : `maestro-${suffix}`;
    process.stdout.write(JSON.stringify(payload));
  ' "$payload")"
  bash "$SCRIPT_DIR/send-two-ios-dev-command.sh" --device "$target" --json "$unique_payload"
}

run_flow() {
  local flow_file="$1"
  maestro test "$PROJECT_DIR/maestro/phase27/${flow_file}"
}

ensure_simulators_booted() {
  bash "$SCRIPT_DIR/boot-two-ios-sims.sh" >/dev/null
}

prepare_signed_in_home() {
  ensure_simulators_booted
  send_dev_command '{"id":"phase27-reset","kind":"state.reset-local"}' "both"
  send_dev_command "$(node -e '
    process.stdout.write(JSON.stringify({
      id: "phase27-auth",
      kind: "session.ensure-auth",
      email: process.argv[1],
      password: process.argv[2],
      strategy: "managed-then-mock",
      label: "Phase 27 ensure auth"
    }));
  ' "$PHASE27_TEST_EMAIL" "$PHASE27_TEST_PASSWORD")" "$SIGN_IN_DEVICE_TARGET"
  send_dev_command '{"id":"phase27-home-route","kind":"navigation.reset","target":{"route":"home"}}' "both"
}

prepare_sync_attention() {
  prepare_signed_in_home
  send_dev_command '{"id":"phase27-seed-pending","kind":"sync.seed-pending","issue":"transport","retryCount":2}' "$DEVICE_TARGET"
  send_dev_command '{"id":"phase27-home-route-after-pending","kind":"navigation.reset","target":{"route":"home"}}' "$DEVICE_TARGET"
}

prepare_signed_in_parity() {
  prepare_signed_in_home
  send_dev_command '{"id":"phase27-parity-curriculum","kind":"navigation.reset","target":{"route":"curriculum"}}' "$DEVICE_TARGET"
}

case "$FLOW_SET" in
  smoke)
    prepare_sync_attention
    run_flow "01_sync_recovery_smoke.yaml"
    ;;
  parity)
    prepare_signed_in_parity
    run_flow "02_signed_in_parity_smoke.yaml"
    ;;
  all)
    prepare_sync_attention
    run_flow "01_sync_recovery_smoke.yaml"
    prepare_signed_in_parity
    run_flow "02_signed_in_parity_smoke.yaml"
    ;;
  *)
    echo "Usage: $0 {all|smoke|parity}" >&2
    exit 1
    ;;
esac
