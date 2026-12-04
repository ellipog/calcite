#!/bin/bash
# wt2's checks; then at d94fb510 spawn rules (CAL-413), copper chests (CAL-432), hooks (CAL-418), lids (CAL-426); then the
# copper golem with debug prints at a145eb10 (CAL-317).
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
bash "$S/checkall.sh" "$S/wt2" > "$S/checkall246-wt2.txt" 2>&1
echo "checkall done" > "$S/done246.txt"
cd "$S/wt-clear" || exit 1
run_at() {
    local commit="$1"
    shift
    git checkout -q --detach "$commit" || { echo "checkout failed: $commit" >> "$S/done246.txt"; return 1; }
    for t in src/calcite.calx src/rig/session.calx rig/runner/sessions.calx rig/runner/tests/test_sessions.calx; do
        if ! calx check "$t" > "$S/check246-$commit.txt" 2>&1; then
            echo "check failed: $t" >> "$S/check246-$commit.txt"
            echo "check failed: $commit" >> "$S/done246.txt"
            return 1
        fi
    done
    for name in "$@"; do
        out="$S/sess246-$commit-$name.txt"
        calx rig/runner/sessions.calx --config "$name" --trace-controls > "$out" 2>&1
        echo "session done" >> "$out"
    done
    echo "sessions done: $commit" >> "$S/done246.txt"
}
run_at d94fb510 spawner-rules copper-chests arrow-riders sculk-lids
run_at a145eb10 copper-golems
echo "all done 246" >> "$S/done246.txt"
