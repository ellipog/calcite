#!/bin/bash
# wt2's checks; then the CAL-420, 413, 418 and 426 landings at fad19b5d; then at 250036a3 the
# sessions in the Nether for structures (CAL-309), copper chests (CAL-432) and shearing (CAL-428).
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
bash "$S/checkall.sh" "$S/wt2" > "$S/checkall247-wt2.txt" 2>&1
bash "$S/checkall.sh" "$S/wt-land" > "$S/checkall247-land.txt" 2>&1
echo "checkall done" > "$S/done247.txt"
cd "$S/wt-clear" || exit 1
run_at() {
    local commit="$1"
    shift
    git checkout -q --detach "$commit" || { echo "checkout failed: $commit" >> "$S/done247.txt"; return 1; }
    for t in src/calcite.calx src/rig/session.calx rig/runner/sessions.calx rig/runner/tests/test_sessions.calx; do
        if ! calx check "$t" > "$S/check247-$commit.txt" 2>&1; then
            echo "check failed: $t" >> "$S/check247-$commit.txt"
            echo "check failed: $commit" >> "$S/done247.txt"
            return 1
        fi
    done
    for name in "$@"; do
        out="$S/sess247-$commit-$name.txt"
        calx rig/runner/sessions.calx --config "$name" --trace-controls > "$out" 2>&1
        echo "session done" >> "$out"
    done
    echo "sessions done: $commit" >> "$S/done247.txt"
}
run_at fad19b5d dolphin-nautilus nautilus-ride steered strider-ride mounted camel-ride happy-ghast-ride spawner-rules spawners spawner-cart arrow-riders rod-casts rod-hooks hook-border fishing arrows bow-shots crossbow-shots piercing multishot tridents sculk-lids lids lid-riders lid-ceiling
run_at 250036a3 fortress-spawns tp-dimension portal-carts forceload copper-chests copper-golem-shear
echo "all done 247" >> "$S/done247.txt"
