#!/bin/bash
# wt2's checks; then at 0f242e3b the copper golem (CAL-317), spawn rules (CAL-413),
# riders (CAL-418), ridden swim (CAL-420) and fortress spawns (CAL-309) sessions.
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
bash "$S/checkall.sh" "$S/wt2" > "$S/checkall245-wt2.txt" 2>&1
echo "checkall done" > "$S/done245.txt"
cd "$S/wt-clear" || exit 1
run_at() {
    local commit="$1"
    shift
    git checkout -q --detach "$commit" || { echo "checkout failed: $commit" >> "$S/done245.txt"; return 1; }
    for t in src/calcite.calx src/rig/session.calx rig/runner/sessions.calx rig/runner/tests/test_sessions.calx; do
        if ! calx check "$t" > "$S/check245-$commit.txt" 2>&1; then
            echo "check failed: $t" >> "$S/check245-$commit.txt"
            echo "check failed: $commit" >> "$S/done245.txt"
            return 1
        fi
    done
    for name in "$@"; do
        out="$S/sess245-$name.txt"
        calx rig/runner/sessions.calx --config "$name" --trace-controls > "$out" 2>&1
        echo "session done" >> "$out"
    done
    echo "sessions done: $commit" >> "$S/done245.txt"
}
run_at 0f242e3b copper-golems spawner-rules arrow-riders arrow-vehicles dolphin-nautilus fortress-spawns
echo "all done 245" >> "$S/done245.txt"
