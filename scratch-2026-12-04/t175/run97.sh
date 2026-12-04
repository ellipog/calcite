#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
# run92's script, Windows PID 3408, finishes first.
while tasklist //FI "PID eq 3408" //NH | grep -q " 3408 "; do
    sleep 20
done
cd "$S/wt-clear" || exit 1
git checkout -q --detach 160d2da2 || exit 1
for name in use_items use_containers dig_drops pistons place-commands world-commands detector-carts path-placed cart-spill piglin-guard witnesses death-bursts piglin-shiny; do
    calx rig/runner/sessions.calx --config "$name" --trace > "$S/sess97-$name.txt" 2>&1
    echo "session done" >> "$S/sess97-$name.txt"
done
echo "all done 97" > "$S/done97.txt"
echo "all done 97"
