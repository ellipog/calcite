#!/bin/bash
# usage: run16.sh: verifies stack 16 in wt-land541, runs the mob test, queues batch 1636. Output in s16run.txt. Deletes nothing.
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
W="$S/wt-land541"
out="$S/s16run.txt"
c=$(git -C "$W" rev-parse HEAD)
echo "stack $c $(date +%T)" > "$out"
bash "$S/verifyq.sh" "$W" >> "$out" 2>&1 || { echo "verify FAILED" >> "$out"; exit 1; }
cd "$W" || exit 1
calx src/test/mob.calx > "$S/alltests/s16-mob.txt" 2>&1 && [ "$(tail -1 "$S/alltests/s16-mob.txt" | tr -d '\r')" = ok ] || { echo "test mob FAILED" >> "$out"; exit 1; }
# shellcheck disable=SC2046
RIG_SLOTS=5 nohup bash "$S/batchq.sh" 1636 "$W" "$c" "--keep" $(cat "$S/s16.txt") > "$S/nohup1636.txt" 2>&1 < /dev/null &
echo "batch 1636 started $(date +%T)" >> "$out"
