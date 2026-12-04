#!/bin/bash
set -u
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
out=build/scratch/d533/t175/batch200.txt
: > $out
for c in spawn-eggs; do
    calx rig/runner/sessions.calx --config $c --trace > build/scratch/d533/t175/run-$c-200.txt 2>&1
    printf '%-14s %s\n' "$c" "$(grep -E '^play ' build/scratch/d533/t175/run-$c-200.txt | head -1)" >> $out
    grep -E '^saved .*differs|seeded again: [0-9]|error|panic|traces' build/scratch/d533/t175/run-$c-200.txt | sed "s/^/    /" >> $out
done
touch build/scratch/d533/t175/b200.done
