#!/bin/bash
# Runs the lockstep check a few times in wt-clear, to catch CAL-297's flake.
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/wt-clear || exit 1
out=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/lock.txt
: > "$out"
for n in 1 2 3 4 5 6; do
    echo "== run $n" >> "$out"
    calx rig/lockstep.calx >> "$out" 2>&1
    echo "exit $?" >> "$out"
done
echo "all done" >> "$out"
