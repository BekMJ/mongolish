#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
FLOW_SET="${1:-all}"
DEVICE_TARGET="${MAESTRO_DEVICE_TARGET:-a}"

export MAESTRO_CLI_NO_ANALYTICS=1
export MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED=true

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

run_flow() {
  local flow_file="$1"
  maestro test "$PROJECT_DIR/maestro/phase16/${flow_file}"
}

prepare_home() {
  send_dev_command '{"id":"maestro-home-reset","kind":"state.reset-local"}'
  send_dev_command '{"id":"maestro-home-guest","kind":"session.continue-guest"}'
}

prepare_lesson_session() {
  prepare_home
  send_dev_command '{"id":"maestro-home-session","kind":"navigation.reset","target":{"route":"lessonSession","lessonId":"lesson-greetings-hello"}}'
}

case "$FLOW_SET" in
  smoke)
    send_dev_command '{"id":"maestro-smoke-reset","kind":"state.reset-local"}'
    run_flow "01_lesson_entry_smoke.yaml"
    ;;
  journey)
    prepare_lesson_session
    run_flow "02_lesson_full_journey.yaml"
    ;;
  resume)
    prepare_lesson_session
    run_flow "03_lesson_resume_draft.yaml"
    ;;
  restart)
    prepare_lesson_session
    run_flow "04_lesson_restart_draft.yaml"
    ;;
  all)
    send_dev_command '{"id":"maestro-all-reset","kind":"state.reset-local"}'
    run_flow "01_lesson_entry_smoke.yaml"
    prepare_lesson_session
    run_flow "02_lesson_full_journey.yaml"
    prepare_lesson_session
    run_flow "03_lesson_resume_draft.yaml"
    prepare_lesson_session
    run_flow "04_lesson_restart_draft.yaml"
    ;;
  *)
    echo "Usage: $0 {all|smoke|journey|resume|restart}" >&2
    exit 1
    ;;
esac
