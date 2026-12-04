#!/bin/bash
# usage: run17.sh: verifies stack 17 in wt-land541, runs the mob test, queues batch 1637. Output in s17run.txt. Deletes nothing.
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
W="$S/wt-land541"
out="$S/s17run.txt"
c=$(git -C "$W" rev-parse HEAD)
echo "stack $c $(date +%T)" > "$out"
bash "$S/verifyq.sh" "$W" >> "$out" 2>&1 || { echo "verify FAILED" >> "$out"; exit 1; }
cd "$W" || exit 1
calx src/test/natural_tags.calx > "$S/alltests/s17-natural_tags.txt" 2>&1 && [ "$(tail -1 "$S/alltests/s17-natural_tags.txt" | tr -d '\r')" = ok ] || { echo "test natural_tags FAILED" >> "$out"; exit 1; }
# shellcheck disable=SC2046
RIG_SLOTS=5 nohup bash "$S/batchq.sh" 1637 "$W" "$c" "--keep" $(cat "$S/s17.txt") > "$S/nohup1637.txt" 2>&1 < /dev/null &
echo "batch 1637 started $(date +%T)" >> "$out"
