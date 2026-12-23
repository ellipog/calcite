#!/usr/bin/env bash
# Whether main can have a deep run now (CAL-3080). Prints, as a step's outputs:
#
#   put_off=RUN   main's newest deep run that was put off since the last one that tested something
#   wait=WHY      why main has to wait, if it does
#
# With BEFORE set to a deep run's ID, only the runs before it count.
#
# A deep run needs over three hours of runner time, which pull requests then wait for, so main's
# begin at least four hours apart. Two don't wait: the first since 03:00 UTC, as the day's nightly
# starts once that has passed, and the one after a run whose repeat failed, as it may have the fix.
set -euo pipefail

pause=$((4 * 3600))
now=$(date -u +%s)
day=$(date -u -d "$(date -u +%F) 03:00" +%s)
if [ "$now" -lt "$day" ]; then day=$((day - 86400)); fi

# A first attempt that was cancelled made way for a newer run, or is about to be repeated.
api="repos/$GITHUB_REPOSITORY/actions"
runs=$(gh api "$api/workflows/rig-deep.yml/runs?event=workflow_run&per_page=100" | jq -r --arg before "${BEFORE:-}" '
    [.workflow_runs[]
        | select($before == "" or .id < ($before | tonumber))
        | select(.display_title | test("^rig-deep [0-9a-f]{40} \\(main\\) rig:[0-9]+$"))
        | select(.conclusion != "skipped" and (.conclusion != "cancelled" or .run_attempt > 1))
    ] | sort_by(-.id)[] | "\(.id) \(.status) \(.conclusion) \(.run_attempt)"')

put_off=""
wait=""
while read -r id status conclusion attempt; do
    if [ -z "$id" ]; then continue; fi
    if [ "$status" != "completed" ]; then
        wait="Deep run $id of main is still going."
        break
    fi
    if [ "$conclusion" != "success" ] && [ "$attempt" != "1" ]; then break; fi
    jobs=$(gh api "$api/runs/$id/jobs?per_page=100")
    began=$(jq -r '
        if .jobs | any((.name | startswith("Build debug (")) and .conclusion != "skipped")
        then .jobs[] | select(.name == "Plan deep checks") | .started_at else empty end' <<< "$jobs")
    # Without its tests, a run was put off or had nothing to test.
    if [ -z "$began" ]; then
        put=$(jq -r 'any(.jobs[].steps[]?; .name == "Put this run off" and .conclusion == "success")' <<< "$jobs")
        if [ -z "$put_off" ] && [ "$put" = "true" ]; then put_off=$id; fi
        continue
    fi
    began=$(date -u -d "$began" +%s)
    if [ "$began" -ge "$day" ] && [ $((now - began)) -lt "$pause" ]; then
        wait="Deep run $id of main began at $(date -u -d "@$began" +%H:%M) UTC, so the next can begin at $(date -u -d "@$((began + pause))" +%H:%M)."
    fi
    break
done <<< "$runs"

echo "put_off=$put_off"
echo "wait=$wait"
