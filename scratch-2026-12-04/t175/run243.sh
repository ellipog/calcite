#!/bin/bash
# wt2's checks again; at d8cd228d (CAL-309) the fortress, cat and natural spawning sessions; then
# the tadpoles debug run at 6c02eb45, every random place printed (CAL-422).
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
bash "$S/checkall.sh" "$S/wt2" > "$S/checkall243-wt2.txt" 2>&1
echo "checkall done" > "$S/done243.txt"
cd "$S/wt-clear" || exit 1
run_at() {
    local commit="$1"
    shift
    git checkout -q --detach "$commit" || { echo "checkout failed: $commit" >> "$S/done243.txt"; return 1; }
    for t in src/calcite.calx src/rig/session.calx rig/runner/sessions.calx rig/runner/tests/test_sessions.calx; do
        if ! calx check "$t" > "$S/check243-$commit.txt" 2>&1; then
            echo "check failed: $t" >> "$S/check243-$commit.txt"
            echo "check failed: $commit" >> "$S/done243.txt"
            return 1
        fi
    done
    for name in "$@"; do
        out="$S/sess243-$name.txt"
        calx rig/runner/sessions.calx --config "$name" --trace-controls > "$out" 2>&1
        echo "session done" >> "$out"
    done
    echo "sessions done: $commit" >> "$S/done243.txt"
}
run_at d8cd228d fortress-spawns cats village-cats mooshrooms
git checkout -q --detach 6c02eb45 && calx check src/calcite.calx > "$S/check243-debug.txt" 2>&1 && calx rig/runner/sessions.calx --config tadpoles --trace-controls > "$S/sess243-tadpoles-debug.txt" 2>&1
echo "all done 243" >> "$S/done243.txt"
