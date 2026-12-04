#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until [ -f "$S/done99.txt" ]; do
    sleep 20
done
cd "$S/wt-clear" || exit 1
git checkout -q --detach 047f1d13 || exit 1
for name in compute-env; do
    calx rig/runner/sessions.calx --config "$name" --trace > "$S/sess100-$name.txt" 2>&1
    echo "session done" >> "$S/sess100-$name.txt"
done
echo "all done 100" > "$S/done100.txt"
echo "all done 100"
