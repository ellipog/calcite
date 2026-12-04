#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until [ -f "$S/done101.txt" ]; do
    sleep 20
done
cd "$S/wt-clear" || exit 1
git checkout -q --detach ae4151b5 || exit 1
for name in dig_drops pistons; do
    calx rig/runner/sessions.calx --config "$name" --trace > "$S/sess102-$name.txt" 2>&1
    echo "session done" >> "$S/sess102-$name.txt"
done
echo "all done 102" > "$S/done102.txt"
echo "all done 102"
