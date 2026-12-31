#!/usr/bin/env bash
set -euo pipefail

# Main Rig-deep delegates both attempts and retry reporting to rig-deep-retry.yml, except for a run whose
# first attempt was put off (CAL-3080).
if [[ "${GITHUB_EVENT_NAME:-}" == workflow_run && "${RIG_DEEP_TARGET_BRANCH:-}" == main && "${RIG_DEEP_WAS_PUT_OFF:-}" != true ]]; then
    exec "$@"
fi

log_dir=$(mktemp -d "${RUNNER_TEMP:?}/test-shard.XXXXXX")
if "$@" 2>&1 | tee "$log_dir/first"; then
    exit 0
fi

# Extract failed test paths from attempt 1. Only use targeted retry if the runner finished with a
# matching failure tally and every top-level FAIL line is a specific test file (never a suite or
# binary build failure).
can_target=$(FAILED_FILE="$log_dir/failed.txt" awk '
    BEGIN { failed_file = ENVIRON["FAILED_FILE"] }
    { sub(/\r$/, "") }
    /^FAIL / {
        name = $2
        sub(/:$/, "", name)
        if ($3 != "builds" && name ~ /^src\/[^[:space:]]+\.calx$/ && name !~ /^src\/test\/(_suite|_ci_|doc_|run\.calx)/) {
            file_fails++
            if (!seen[name]++) print name > failed_file
        } else {
            other++
        }
        next
    }
    /^[0-9]+ passed, [0-9]+ failed, in [0-9.]+s$/ {
        tally_seen++
        tally_fails = $3 + 0
        next
    }
    /^[0-9]+ inline test run\(s\) failed in [0-9.]+s$/ {
        tally_seen++
        tally_fails = $1 + 0
        next
    }
    END {
        if (other == 0 && tally_seen == 1 && tally_fails == file_fails && file_fails > 0) {
            print "ok"
        } else {
            print "full"
        }
    }
' "$log_dir/first")

retry_cmd=("$@")
targeted="false"
if [ "$can_target" = "ok" ] && [ -s "$log_dir/failed.txt" ]; then
    prog_base=$(basename "${1//\\//}")
    arg2="${2:-}"
    arg2="${arg2//\\//}"
    is_suite_runner="false"
    is_stack_runner="false"
    is_inline_runner="false"
    case "$prog_base" in
        run|run.exe|ci-run|ci-run.exe)
            is_suite_runner="true"
            ;;
        ci-stack-depth)
            # The tests that passed had their stacks measured too. Only once all of those are under
            # the limit is what's left to repeat just the tests that failed.
            if grep -q '^deepest: ' "$log_dir/first" && ! grep -Eq '^stack_depth: [0-9]+ over ' "$log_dir/first"; then
                is_suite_runner="true"
                is_stack_runner="true"
            fi
            ;;
        run_inline_tests|run_inline_tests.exe)
            is_inline_runner="true"
            ;;
        calx|calx.exe)
            if [ "$arg2" = "tools/run_inline_tests.calx" ]; then
                is_inline_runner="true"
            elif [ "$arg2" = "src/test/run.calx" ]; then
                is_suite_runner="true"
            fi
            ;;
    esac

    if [ "$is_suite_runner" = "true" ] && ! grep -qv '^src/test/' "$log_dir/failed.txt"; then
        # Rebuild args without --shard/--only-file and without duplicating --no-* flags.
        rebuilt=()
        skip_next="false"
        has_positional="false"
        had_no_packets="false"
        idx=0
        start_idx=1
        if [ "$prog_base" = "calx" ] || [ "$prog_base" = "calx.exe" ]; then
            rebuilt+=("$1" "$2")
            start_idx=2
        else
            rebuilt+=("$1")
        fi
        for arg in "${@:$((start_idx + 1))}"; do
            if [ "$skip_next" = "true" ]; then
                skip_next="false"
                continue
            fi
            case "$arg" in
                --)
                    has_positional="true"
                    rebuilt+=("$arg")
                    ;;
                --shard|--only-file)
                    skip_next="true"
                    ;;
                --shard=*|--only-file=*)
                    ;;
                --no-docs|--no-builds)
                    ;;
                --no-packets)
                    had_no_packets="true"
                    ;;
                --jobs|--mode|--prebuilt-suite|--ci-group|--prebuilt-server|--prebuilt-unit|--plugin-fixtures-dir)
                    rebuilt+=("$arg")
                    idx=1
                    ;;
                -*)
                    rebuilt+=("$arg")
                    if [ "$idx" = "1" ]; then
                        idx=0
                    fi
                    ;;
                *)
                    if [ "$idx" = "1" ]; then
                        rebuilt+=("$arg")
                        idx=0
                    else
                        has_positional="true"
                        rebuilt+=("$arg")
                    fi
                    ;;
            esac
        done
        if [ "$has_positional" = "false" ]; then
            retry_cmd=("${rebuilt[@]}" --shard 1/1)
            if [ "$is_stack_runner" = "false" ]; then
                retry_cmd+=(--no-docs --no-builds)
            fi
            if [ "$had_no_packets" = "true" ]; then
                retry_cmd+=(--no-packets)
            fi
            retry_cmd+=(--only-file "$log_dir/failed.txt")
            targeted="true"
        fi
    elif [ "$is_inline_runner" = "true" ] && ! grep -q '^src/test/' "$log_dir/failed.txt"; then
        rebuilt=()
        skip_next="false"
        take_val="false"
        after_ddash="false"
        start_idx=1
        if [ "$prog_base" = "calx" ] || [ "$prog_base" = "calx.exe" ]; then
            rebuilt+=("$1" "$2")
            start_idx=2
        else
            rebuilt+=("$1")
        fi
        for arg in "${@:$((start_idx + 1))}"; do
            if [ "$skip_next" = "true" ]; then
                skip_next="false"
                continue
            fi
            if [ "$take_val" = "true" ]; then
                rebuilt+=("$arg")
                take_val="false"
                continue
            fi
            if [ "$after_ddash" = "true" ]; then
                continue
            fi
            case "$arg" in
                --)
                    after_ddash="true"
                    ;;
                --only-file)
                    skip_next="true"
                    ;;
                --only-file=*)
                    ;;
                --jobs)
                    rebuilt+=("$arg")
                    take_val="true"
                    ;;
                -*)
                    rebuilt+=("$arg")
                    ;;
                *)
                    # Drop prior positional inline file paths so --only-file runs only failures.
                    ;;
            esac
        done
        retry_cmd=("${rebuilt[@]}" --only-file "$log_dir/failed.txt")
        targeted="true"
    fi
fi

if [ "$targeted" = "true" ]; then
    fail_count=$(wc -l < "$log_dir/failed.txt" | tr -d ' ')
    echo "::warning::Test shard failed ($fail_count test(s)). Retrying failed test(s) only."
else
    echo "::warning::Test shard failed. Retrying once."
fi

status=0
"${retry_cmd[@]}" 2>&1 | tee "$log_dir/second" || status=$?

# Name everything that failed and then passed, in the summary and as a warning on the job, as the job
# ends green and a race could hide behind that (CAL-3080).
run_url="$GITHUB_SERVER_URL/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID/attempts/$GITHUB_RUN_ATTEMPT"
SUMMARY="${GITHUB_STEP_SUMMARY:?}" awk -v url="$run_url" -v status="$status" '
    function flaked(what, warning) {
        if (!header++) print "### Flakes on shard retry" >> ENVIRON["SUMMARY"]
        printf "- %s ([run](%s))\n", what, url >> ENVIRON["SUMMARY"]
        printf "::warning title=Flaky test::%s, then passed when it ran again.\n", warning
    }
    { sub(/\r$/, "") }
    FILENAME == ARGV[1] {
        if (/^FAIL / && $3 != "builds" && $2 ~ /^src\/[^[:space:]]+\.calx:?$/) {
            sub(/:$/, "", $2)
            if (!failed[$2]++) order[++n] = $2
        } else if (sub(/^FAIL +/, "")) {
            # A build, or an example in the docs. The second try names those only if they fail again.
            sub(/( \((debug|release)\))?: .*/, "")
            if (!failed[$0]++) { order[++n] = $0; other[$0] = 1 }
        }
        next
    }
    /^ok[[:space:]]+/ {
        sub(/:$/, "", $2)
        passed[$2] = 1
    }
    END {
        for (i = 1; i <= n; i++) {
            name = order[i]
            if (status == 0 || (passed[name] && !other[name])) flaked("`" name "`", name " failed")
        }
        # As when the first try crashed.
        if (status == 0 && !header) flaked("A failure that names no test", "This job failed without naming a test")
    }
' "$log_dir/first" "$log_dir/second"
exit "$status"
