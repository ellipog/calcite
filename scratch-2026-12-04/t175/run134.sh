#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until [ -f "$S/done133.txt" ]; do
    sleep 20
done
cd "$S/wt-clear" || exit 1
git checkout -q --detach 252875ea || { echo "checkout failed" > "$S/sess134-forced.txt"; echo "all done 134" > "$S/done134.txt"; exit 1; }
calx oracle/adapter.calx > "$S/sess134-adapter.txt" 2>&1
for attempt in 1 2 3; do
    calx rig/runner/sessions.calx --config forced --trace --trace-controls > "$S/sess134-forced.txt" 2>&1
    if grep -qE "can.t write|never said" "$S/sess134-forced.txt"; then
        sleep 60
        continue
    fi
    break
done
echo "session done" >> "$S/sess134-forced.txt"
echo "all done 134" > "$S/done134.txt"
echo "all done 134"
