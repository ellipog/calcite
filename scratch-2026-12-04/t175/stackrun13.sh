#!/bin/bash
# usage: stackrun13.sh: verifies landing stack 13 in wt-land1275, runs its cards' unit tests, then
# queues its rig batch 1632 with the sessions in s13.txt. Output goes to stackrun13.txt. Deletes nothing.
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
W="$S/wt-land1275"
out="$S/stackrun13.txt"
commit=$(git -C "$W" rev-parse HEAD)
echo "stack $commit $(date +%T)" > "$out"
if ! bash "$S/verifyq.sh" "$W" >> "$out" 2>&1; then
    echo "verify FAILED" >> "$out"
    exit 1
fi
cd "$W" || exit 1
for t in loot_conditions bundle_weight menu minecart digging item_entity beacon block_entities block_entity_ticks block_entity_updates level levels; do
    if calx "src/test/$t.calx" > "$S/alltests/s13-$t.txt" 2>&1 && [ "$(tail -1 "$S/alltests/s13-$t.txt" | tr -d '\r')" = "ok" ]; then
        echo "test $t ok" >> "$out"
    else
        echo "test $t FAILED" >> "$out"
        tail -6 "$S/alltests/s13-$t.txt" >> "$out"
        exit 1
    fi
done
# shellcheck disable=SC2046
RIG_SLOTS=5 nohup bash "$S/batchq.sh" 1632 "$W" "$commit" "--keep" $(cat "$S/s13.txt") > "$S/nohup1632.txt" 2>&1 < /dev/null &
echo "batch 1632 started $(date +%T)" >> "$out"
