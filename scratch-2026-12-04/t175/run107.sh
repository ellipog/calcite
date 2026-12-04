#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until [ -f "$S/done106.txt" ]; do
    sleep 20
done
cd "$S/wt-clear" || exit 1
git checkout -q --detach 447e0b06 || exit 1
for name in cart-spill witnesses; do
    calx rig/runner/sessions.calx --config "$name" --trace --tape > "$S/sess107-$name.txt" 2>&1
    echo "session done" >> "$S/sess107-$name.txt"
done
echo "all done 107" > "$S/done107.txt"
echo "all done 107"
