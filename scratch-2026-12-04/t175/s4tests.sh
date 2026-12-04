#!/bin/bash
# usage: s4tests.sh: runs landing stack 4's card tests in wt-bis2 one at a time. Output in s4tests.txt.
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
cd "$S/wt-bis2" || exit 1
out="$S/s4tests.txt"
echo "stack $(git rev-parse --short HEAD) $(date +%T)" > "$out"
for t in shulker_support block_entities pick_data trial_order block_entity_updates generated_templates goals item_entity menu jigsaw_logs flat_gen; do
    if calx "src/test/$t.calx" > "$S/alltests/s4-$t.txt" 2>&1 && [ "$(tail -1 "$S/alltests/s4-$t.txt" | tr -d '\r')" = "ok" ]; then
        echo "test $t ok" >> "$out"
    else
        echo "test $t FAILED" >> "$out"
        tail -6 "$S/alltests/s4-$t.txt" >> "$out"
    fi
done
echo "done $(date +%T)" >> "$out"
