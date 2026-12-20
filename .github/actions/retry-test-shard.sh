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

# Extract failed test paths from attempt 1. Only use targeted retry if every FAIL line is a
# specific test file and the command is one of our runners that supports --only-file.
other_fails=$(awk '
    $1 == "FAIL" {
        name = $2
        sub(/:$/, "", name)
        if (name ~ /^src\/[^[:space:]]+\.calx$/) {
            if (!seen[name]++) print name > failed_file
        } else {
            other++
        }
    }
    END { print other + 0 }
' failed_file="$log_dir/failed.txt" "$log_dir/first")

retry_cmd=("$@")
targeted="false"
if [ "$other_fails" = "0" ] && [ -s "$log_dir/failed.txt" ]; then
    prog_base=$(basename "$1")
    is_suite_runner="false"
    is_inline_runner="false"
    case "$prog_base" in
        run|run.exe|ci-run|ci-run.exe)
            is_suite_runner="true"
            ;;
        run_inline_tests|run_inline_tests.exe)
            is_inline_runner="true"
            ;;
        calx|calx.exe)
            if [ "${2:-}" = "tools/run_inline_tests.calx" ]; then
                is_inline_runner="true"
            elif [ "${2:-}" = "src/test/run.calx" ]; then
                is_suite_runner="true"
            fi
            ;;
    esac

    if [ "$is_suite_runner" = "true" ] && ! grep -qv '^src/test/' "$log_dir/failed.txt"; then
        # Rebuild args without --shard/--only-file and without non-test checks already passed.
        rebuilt=()
        skip_next="false"
        has_positional="false"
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
                --shard|--only-file)
                    skip_next="true"
                    ;;
                --shard=*|--only-file=*)
                    ;;
                --jobs|--mode|--prebuilt-suite|--ci-group|--prebuilt-server|--prebuilt-unit|--plugin-fixtures-dir)
                    rebuilt+=("$arg")
                    idx=1
                    ;;
                -*)
                    if [ "$idx" = "1" ]; then
                        rebuilt+=("$arg")
                        idx=0
                    else
                        rebuilt+=("$arg")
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
            retry_cmd=("${rebuilt[@]}" --shard 1/1 --no-docs --no-builds --no-packets --only-file "$log_dir/failed.txt")
            targeted="true"
        fi
    elif [ "$is_inline_runner" = "true" ] && ! grep -q '^src/test/' "$log_dir/failed.txt"; then
        rebuilt=()
        skip_next="false"
        take_val="false"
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
            case "$arg" in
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
