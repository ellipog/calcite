#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until [ -f "$S/done111.txt" ]; do
    sleep 20
done
cd "$S/wt-clear" || exit 1
git checkout -q --detach fba9ec3f || exit 1
for name in cart-spill chest-minecarts boats; do
    calx rig/runner/sessions.calx --config "$name" --trace --tape > "$S/sess112-$name.txt" 2>&1
    echo "session done" >> "$S/sess112-$name.txt"
done
echo "all done 112" > "$S/done112.txt"
echo "all done 112"
