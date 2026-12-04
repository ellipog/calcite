#!/bin/bash
# At dfeb0bd3 the copper golem (CAL-317) with its chests read through the shared item
# codecs; at 9321b5d2 structure blocks (CAL-415) and the template placements beside them.
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
echo "start" > "$S/done248.txt"
cd "$S/wt-clear" || exit 1
run_at() {
    local commit="$1"
    shift
    git checkout -q --detach "$commit" || { echo "checkout failed: $commit" >> "$S/done248.txt"; return 1; }
    for t in src/calcite.calx src/rig/session.calx rig/runner/sessions.calx rig/runner/tests/test_sessions.calx; do
        if ! calx check "$t" > "$S/check248-$commit.txt" 2>&1; then
            echo "check failed: $t" >> "$S/check248-$commit.txt"
            echo "check failed: $commit" >> "$S/done248.txt"
            return 1
        fi
    done
    for name in "$@"; do
        out="$S/sess248-$commit-$name.txt"
        calx rig/runner/sessions.calx --config "$name" --trace-controls > "$out" 2>&1
        echo "session done" >> "$out"
    done
    echo "sessions done: $commit" >> "$S/done248.txt"
}
run_at fad19b5d tp-dimension
run_at d94fb510 tp-dimension
run_at 44722e7c tp-dimension
run_at dfeb0bd3 copper-golems copper-golem-shear golem-build
run_at 7795fdde fortress-spawns golem-loot golem-cats golem-statue copper-golems structure-blocks command-edit place-commands template-loot structure-piece shulker-scale shulkers riding jockeys mounted component-predicates clear item-modifiers checks duel
bash "$S/checkall.sh" "$S/wt-clear" > "$S/checkall248.txt" 2>&1
echo "all done 248" >> "$S/done248.txt"
