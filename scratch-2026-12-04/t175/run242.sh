#!/bin/bash
# wt2's checks; then at 2bfe706e (CAL-413, CAL-418, CAL-420, CAL-423) their sessions; then at
# 3aced7a1 (CAL-309) the fortress, cat and natural spawning sessions.
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
bash "$S/checkall.sh" "$S/wt2" > "$S/checkall242-wt2.txt" 2>&1
echo "checkall done" > "$S/done242.txt"
cd "$S/wt-clear" || exit 1
run_at() {
    local commit="$1"
    shift
    git checkout -q --detach "$commit" || { echo "checkout failed: $commit" >> "$S/done242.txt"; return 1; }
    for t in src/calcite.calx src/rig/session.calx rig/runner/sessions.calx rig/runner/tests/test_sessions.calx; do
        if ! calx check "$t" > "$S/check242-$commit.txt" 2>&1; then
            echo "check failed: $t" >> "$S/check242-$commit.txt"
            echo "check failed: $commit" >> "$S/done242.txt"
            return 1
        fi
    done
    for name in "$@"; do
        out="$S/sess242-$name.txt"
        calx rig/runner/sessions.calx --config "$name" --trace-controls > "$out" 2>&1
        echo "session done" >> "$out"
    done
    echo "sessions done: $commit" >> "$S/done242.txt"
}
run_at 2bfe706e spawner-rules spawners arrow-riders arrow-vehicles rod-hooks sculk-eaten eaten dolphin-nautilus nautilus-ride nautilus-fight nautilus-breed zombie-nautiluses
run_at 3aced7a1 fortress-spawns cats village-cats mooshrooms
echo "all done 242" >> "$S/done242.txt"
