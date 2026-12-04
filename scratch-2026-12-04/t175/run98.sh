#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until [ -f "$S/done97.txt" ]; do
    sleep 20
done
cd "$S/wt-clear" || exit 1
git checkout -q --detach e2294818 || exit 1
for name in sleep-hurt; do
    calx rig/runner/sessions.calx --config "$name" --trace > "$S/sess98-$name.txt" 2>&1
    echo "session done" >> "$S/sess98-$name.txt"
done
echo "all done 98" > "$S/done98.txt"
echo "all done 98"
