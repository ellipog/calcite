#!/bin/bash
# usage: stackrun14.sh: verifies landing stack 14 in wt-bis3, runs its cards' unit tests, then
# queues its rig batch 1634 with the sessions in s14.txt. Output goes to stackrun14.txt. Deletes nothing.
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
W="$S/wt-bis3"
out="$S/stackrun14.txt"
commit=$(git -C "$W" rev-parse HEAD)
echo "stack $commit $(date +%T)" > "$out"
if ! bash "$S/verifyq.sh" "$W" >> "$out" 2>&1; then
    echo "verify FAILED" >> "$out"
    exit 1
fi
cd "$W" || exit 1
for t in loot_conditions generated_templates digging datafix_chunk level; do
    if calx "src/test/$t.calx" > "$S/alltests/s14-$t.txt" 2>&1 && [ "$(tail -1 "$S/alltests/s14-$t.txt" | tr -d '\r')" = "ok" ]; then
        echo "test $t ok" >> "$out"
    else
        echo "test $t FAILED" >> "$out"
        tail -6 "$S/alltests/s14-$t.txt" >> "$out"
        exit 1
    fi
done
# shellcheck disable=SC2046
RIG_SLOTS=5 nohup bash "$S/batchq.sh" 1634 "$W" "$commit" "--keep" $(cat "$S/s14.txt") > "$S/nohup1634.txt" 2>&1 < /dev/null &
echo "batch 1634 started $(date +%T)" >> "$out"
