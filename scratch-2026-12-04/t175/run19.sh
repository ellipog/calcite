#!/bin/bash
# usage: run19.sh: verifies stack 19 in wt-land541, runs the template test, queues batch 1642. Output in s19run.txt. Deletes nothing.
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
W="$S/wt-land541"
out="$S/s19run.txt"
c=$(git -C "$W" rev-parse HEAD)
echo "stack $c $(date +%T)" > "$out"
bash "$S/verifyq.sh" "$W" >> "$out" 2>&1 || { echo "verify FAILED" >> "$out"; exit 1; }
cd "$W" || exit 1
calx src/test/generated_templates.calx > "$S/alltests/s19-generated_templates.txt" 2>&1 && [ "$(tail -1 "$S/alltests/s19-generated_templates.txt" | tr -d '\r')" = ok ] || { echo "test generated_templates FAILED" >> "$out"; exit 1; }
# shellcheck disable=SC2046
RIG_SLOTS=5 nohup bash "$S/batchq.sh" 1642 "$W" "$c" "--keep" $(cat "$S/s19.txt") > "$S/nohup1642.txt" 2>&1 < /dev/null &
echo "batch 1642 started $(date +%T)" >> "$out"
