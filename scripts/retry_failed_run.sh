#!/usr/bin/env bash
# Rerun a failed GeoJSON build after each of the given waiting times (minutes).
# Only failures while generating the files are retried: nothing is published then.
set -euo pipefail

: "${GITHUB_REPOSITORY:?}" "${RUN_ID:?}" "${WORKFLOW_ID:?}"
GENERATE_STEP='Generate GeoJSON from fresh source data'
api="repos/$GITHUB_REPOSITORY/actions"

run_field() { gh api "$api/runs/$RUN_ID" --jq "$1"; }

for minutes in "$@"; do
  failed_step="$(gh api "$api/runs/$RUN_ID/jobs" \
    --jq '.jobs[].steps[]? | select(.conclusion == "failure") | .name')"
  if [[ "$failed_step" != "$GENERATE_STEP" ]]; then
    echo "::error::Not retrying, failed step: ${failed_step:-unknown}"
    exit 1
  fi

  attempt="$(run_field .run_attempt)"
  echo "Attempt $attempt failed; next attempt in $minutes minutes."
  sleep "$((minutes * 60))"

  # Someone may have restarted the build by hand in the meantime.
  if [[ "$(run_field .run_attempt)" != "$attempt" ]]; then
    echo "The run was already restarted by hand; stopping."
    exit 0
  fi
  newer="$(gh api "$api/workflows/$WORKFLOW_ID/runs?per_page=20" \
    --jq "[.workflow_runs[] | select(.id > $RUN_ID and (.status != \"completed\" or .conclusion == \"success\"))] | length")"
  if [[ "$newer" != 0 ]]; then
    echo "A newer run is active or succeeded; stopping."
    exit 0
  fi

  gh run rerun "$RUN_ID" --failed --repo "$GITHUB_REPOSITORY"
  # A failed status query must not end the waiting; the job timeout limits it.
  until state="$(run_field '"\(.run_attempt) \(.status) \(.conclusion)"')" &&
    [[ "$state" == "$((attempt + 1)) completed "* ]]; do
    sleep 30
  done
  conclusion="${state##* }"
  echo "Attempt $((attempt + 1)): $conclusion"
  case "$conclusion" in
    success) exit 0 ;;
    failure) ;;
    *) exit 1 ;;
  esac
done

echo "::error::GeoJSON build still failing after all retries."
exit 1
