#!/bin/bash
# usage: run18.sh: verifies stack 18 in wt-land1275, runs the block entity test, queues batch 1641. Output in s18run.txt. Deletes nothing.
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
W="$S/wt-land1275"
out="$S/s18run.txt"
c=$(git -C "$W" rev-parse HEAD)
echo "stack $c $(date +%T)" > "$out"
bash "$S/verifyq.sh" "$W" >> "$out" 2>&1 || { echo "verify FAILED" >> "$out"; exit 1; }
cd "$W" || exit 1
calx src/test/block_entity_updates.calx > "$S/alltests/s18-block_entity_updates.txt" 2>&1 && [ "$(tail -1 "$S/alltests/s18-block_entity_updates.txt" | tr -d '\r')" = ok ] || { echo "test block_entity_updates FAILED" >> "$out"; exit 1; }
# shellcheck disable=SC2046
RIG_SLOTS=5 nohup bash "$S/batchq.sh" 1641 "$W" "$c" "--keep" $(cat "$S/s18.txt") > "$S/nohup1641.txt" 2>&1 < /dev/null &
echo "batch 1641 started $(date +%T)" >> "$out"
