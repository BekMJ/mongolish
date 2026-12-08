#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
DEVICE_TARGET="${MAESTRO_DEVICE_TARGET:-a}"

export MAESTRO_CLI_NO_ANALYTICS=1
export MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED=true
export MAESTRO_DRIVER_STARTUP_TIMEOUT="${MAESTRO_DRIVER_STARTUP_TIMEOUT:-120000}"

send_dev_command() {
  local payload="$1"
  local unique_payload
  unique_payload="$(node -e '
    const payload = JSON.parse(process.argv[1]);
    const suffix = `${Date.now()}-${Math.floor(Math.random() * 100000)}`;
    payload.id = typeof payload.id === "string" ? `${payload.id}-${suffix}` : `maestro-${suffix}`;
    process.stdout.write(JSON.stringify(payload));
  ' "$payload")"
  bash "$SCRIPT_DIR/send-two-ios-dev-command.sh" --device "$DEVICE_TARGET" --json "$unique_payload"
}

prepare_curriculum_entry() {
  send_dev_command '{"id":"maestro-phase18-reset","kind":"state.reset-local"}'
  send_dev_command '{"id":"maestro-phase18-guest","kind":"session.continue-guest"}'
  send_dev_command '{"id":"maestro-phase18-home","kind":"navigation.reset","target":{"route":"home"}}'
}

prepare_curriculum_entry
maestro test "$PROJECT_DIR/maestro/phase18/01_provider_smoke.yaml"
