#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until [ -f "$S/done123.txt" ]; do
    sleep 20
done
cd "$S/wt-clear" || exit 1
git checkout -q --detach 252875ea || { echo "checkout failed" > "$S/sess124-forced.txt"; echo "all done 124" > "$S/done124.txt"; exit 1; }
calx oracle/adapter.calx > "$S/sess124-adapter.txt" 2>&1
for attempt in 1 2 3; do
    calx rig/runner/sessions.calx --config forced --trace --trace-controls > "$S/sess124-forced.txt" 2>&1
    if grep -q "can't write" "$S/sess124-forced.txt"; then
        sleep 60
        continue
    fi
    break
done
echo "session done" >> "$S/sess124-forced.txt"
echo "all done 124" > "$S/done124.txt"
echo "all done 124"
