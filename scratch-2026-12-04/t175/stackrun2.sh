#!/bin/bash
# usage: stackrun2.sh: verifies landing stack 2 in wt-land1275, runs the unit tests its cards
# touched one at a time, then starts its two rig batches, 1592 in wt-land1275 and 1593 in
# wt-land541, at the same commit, with the sessions in s2a.txt and s2b.txt. Output goes to
# stackrun2.txt. Nothing is deleted.
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
W="$S/wt-land1275"
out="$S/stackrun2.txt"
commit=$(git -C "$W" rev-parse HEAD)
echo "stack $commit $(date +%T)" > "$out"
if ! bash "$S/verifyq.sh" "$W" >> "$out" 2>&1; then
    echo "verify FAILED" >> "$out"
    exit 1
fi
cd "$W" || exit 1
failed=0
for t in advancement_tree block_entity_ticks cloud datafix_chunk digging experience_orb experimental_redstone filefix functions goals item_entity item_use java_uuid level living loot_conditions minecart mob navigation omen_spawner orientation path_finder players poi portal replay sources text_filter trial_order world_gen; do
    if calx "src/test/$t.calx" > "$S/stack2test-$t.txt" 2>&1 && [ "$(tail -1 "$S/stack2test-$t.txt" | tr -d '\r')" = "ok" ]; then
        echo "test $t ok" >> "$out"
    else
        echo "test $t FAILED" >> "$out"
        tail -15 "$S/stack2test-$t.txt" >> "$out"
        failed=1
    fi
done
if calx test rig/runner/tests/test_sessiondiff.calx > "$S/stack2test-sessiondiff.txt" 2>&1; then
    echo "test sessiondiff ok" >> "$out"
else
    echo "test sessiondiff FAILED" >> "$out"
    tail -15 "$S/stack2test-sessiondiff.txt" >> "$out"
    failed=1
fi
if [ "$failed" != 0 ]; then
    echo "tests FAILED $(date +%T)" >> "$out"
    exit 1
fi
echo "tests passed $(date +%T)" >> "$out"
git -C "$S/wt-land541" checkout -q --detach "$commit" || { echo "wt-land541 checkout FAILED" >> "$out"; exit 1; }
# shellcheck disable=SC2046
RIG_SLOTS=5 nohup bash "$S/batchq.sh" 1592 "$W" "$commit" "--keep" $(cat "$S/s2a.txt") > "$S/nohup1592.txt" 2>&1 < /dev/null &
# shellcheck disable=SC2046
RIG_SLOTS=5 nohup bash "$S/batchq.sh" 1593 "$S/wt-land541" "$commit" "--keep" $(cat "$S/s2b.txt") > "$S/nohup1593.txt" 2>&1 < /dev/null &
echo "batches 1592 and 1593 started $(date +%T)" >> "$out"
