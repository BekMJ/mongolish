#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
source "$SCRIPT_DIR/two-ios-common.sh"

echo "Mongolish managed backend release preflight"
echo "Generated: $(date -u +"%Y-%m-%dT%H:%M:%SZ")"
echo

two_ios_print_provider_preflight

echo
echo "Evidence rules:"
echo "- Save this output as Phase 36 managed-preflight evidence."
echo "- Do not paste raw publishable keys, service-role keys, or database passwords."
echo "- READY only means managed env/schema preflight passed; live auth/sync smoke must still run."

if [[ -n "${TWO_IOS_RELEASE_BLOCKERS:-}" ]]; then
  exit 1
fi
