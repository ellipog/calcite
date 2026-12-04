#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until [ -f "$S/done107.txt" ]; do
    sleep 20
done
cd "$S/wt-clear" || exit 1
git checkout -q --detach 33e86042 || exit 1
for name in template-loot; do
    calx rig/runner/sessions.calx --config "$name" --trace > "$S/sess108-$name.txt" 2>&1
    echo "session done" >> "$S/sess108-$name.txt"
done
echo "all done 108" > "$S/done108.txt"
echo "all done 108"
