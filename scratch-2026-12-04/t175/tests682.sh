#!/bin/bash
# Runs the unit tests and the session runner test of the throwaway worktree wt-test682, one
# file at a time, into tests682.txt.
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
cd "$S/wt-test682" || exit 1
: > "$S/tests682.txt"
for t in src/test/arrow.calx src/test/block_entities.calx src/test/block_entity_ticks.calx src/test/consume_effects.calx src/test/environment.calx src/test/flat_gen.calx src/test/mob.calx src/test/goals.calx src/test/living.calx src/test/scoreboard.calx src/test/natural.calx src/test/loot.calx src/test/block_level.calx; do
    [ -f "$t" ] || { echo "== $t: none" >> "$S/tests682.txt"; continue; }
    if calx "$t" > "$S/t682.out" 2>&1; then
        echo "== $t: passed ($(tail -1 "$S/t682.out"))" >> "$S/tests682.txt"
    else
        echo "== $t: FAILED" >> "$S/tests682.txt"
        tail -30 "$S/t682.out" >> "$S/tests682.txt"
    fi
done
echo "tests done" >> "$S/tests682.txt"
