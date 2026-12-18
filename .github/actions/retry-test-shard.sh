#!/usr/bin/env bash
set -euo pipefail

# Main Rig-deep delegates both attempts and retry reporting to rig-deep-retry.yml.
if [[ "${GITHUB_EVENT_NAME:-}" == workflow_run && "${RIG_DEEP_TARGET_BRANCH:-}" == main ]]; then
    exec "$@"
fi

log_dir=$(mktemp -d "${RUNNER_TEMP:?}/test-shard.XXXXXX")
if "$@" 2>&1 | tee "$log_dir/first"; then
    exit 0
fi

echo "::warning::Test shard failed. Retrying once."
status=0
"$@" 2>&1 | tee "$log_dir/second" || status=$?

# Report only tests that were explicitly observed failing and then passing.
run_url="$GITHUB_SERVER_URL/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID/attempts/$GITHUB_RUN_ATTEMPT"
awk -v url="$run_url" '
    FILENAME == ARGV[1] {
        if ($1 == "FAIL" && $2 ~ /^src\/[^[:space:]]+\.calx:?$/) {
            sub(/:$/, "", $2)
            if (!failed[$2]++) order[++n] = $2
        }
        next
    }
    $1 == "ok" {
        sub(/:$/, "", $2)
        passed[$2] = 1
    }
    END {
        header = 0
        for (i = 1; i <= n; i++) {
            name = order[i]
            if (!passed[name]) continue
            if (!header++) print "### Flakes on shard retry"
            printf "- `%s` ([run](%s))\n", name, url
        }
    }
' "$log_dir/first" "$log_dir/second" >> "${GITHUB_STEP_SUMMARY:?}"
exit "$status"
