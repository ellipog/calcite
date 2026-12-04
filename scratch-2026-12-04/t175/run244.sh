#!/bin/bash
# wt2's checks and wt-land's rig check (CAL-423); then at e52fa4f5 the copper golem (CAL-317),
# spawn rules (CAL-413), riders (CAL-418) and ridden swim (CAL-420) sessions.
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
bash "$S/checkall.sh" "$S/wt2" > "$S/checkall244-wt2.txt" 2>&1
echo "checkall done" > "$S/done244.txt"
cd "$S/wt-land" || exit 1
for t in src/calcite.calx src/rig/session.calx rig/runner/sessions.calx rig/runner/tests/test_sessions.calx; do
    calx check "$t" > "$S/check244-land.txt" 2>&1 || { echo "land check failed: $t" >> "$S/done244.txt"; break; }
done
echo "land checked" >> "$S/done244.txt"
cd "$S/wt-clear" || exit 1
run_at() {
    local commit="$1"
    shift
    git checkout -q --detach "$commit" || { echo "checkout failed: $commit" >> "$S/done244.txt"; return 1; }
    for t in src/calcite.calx src/rig/session.calx rig/runner/sessions.calx rig/runner/tests/test_sessions.calx; do
        if ! calx check "$t" > "$S/check244-$commit.txt" 2>&1; then
            echo "check failed: $t" >> "$S/check244-$commit.txt"
            echo "check failed: $commit" >> "$S/done244.txt"
            return 1
        fi
    done
    for name in "$@"; do
        out="$S/sess244-$name.txt"
        calx rig/runner/sessions.calx --config "$name" --trace-controls > "$out" 2>&1
        echo "session done" >> "$out"
    done
    echo "sessions done: $commit" >> "$S/done244.txt"
}
run_at e52fa4f5 copper-golems spawner-rules arrow-riders arrow-vehicles dolphin-nautilus
echo "all done 244" >> "$S/done244.txt"
