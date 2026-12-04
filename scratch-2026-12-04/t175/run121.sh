#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until [ -f "$S/done120.txt" ]; do
    sleep 20
done
cd "$S/wt-clear" || exit 1
git checkout -q --detach 75c572b1 || { echo "checkout failed" > "$S/sess121-piglin-ride.txt"; echo "all done 121" > "$S/done121.txt"; exit 1; }
calx oracle/adapter.calx > "$S/sess121-adapter.txt" 2>&1
for attempt in 1 2 3; do
    calx rig/runner/sessions.calx --config piglin-ride --trace --trace-controls > "$S/sess121-piglin-ride.txt" 2>&1
    if grep -q "can't write" "$S/sess121-piglin-ride.txt"; then
        sleep 60
        continue
    fi
    break
done
echo "session done" >> "$S/sess121-piglin-ride.txt"
echo "all done 121" > "$S/done121.txt"
echo "all done 121"
