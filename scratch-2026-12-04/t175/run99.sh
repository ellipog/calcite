#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until [ -f "$S/done98.txt" ]; do
    sleep 20
done
cd "$S/wt-clear" || exit 1
git checkout -q --detach 128ced6f || exit 1
for name in template-loot; do
    calx rig/runner/sessions.calx --config "$name" --trace > "$S/sess99-$name.txt" 2>&1
    echo "session done" >> "$S/sess99-$name.txt"
done
echo "all done 99" > "$S/done99.txt"
echo "all done 99"
