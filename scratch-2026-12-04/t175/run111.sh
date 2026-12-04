#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until [ -f "$S/done110.txt" ]; do
    sleep 20
done
cd "$S/wt-clear" || exit 1
git fetch -q
git checkout -q --detach 5f77d7d5 || exit 1
for name in command-carts spawner-cart command-edit; do
    calx rig/runner/sessions.calx --config "$name" --trace > "$S/sess111-$name.txt" 2>&1
    echo "session done" >> "$S/sess111-$name.txt"
done
echo "all done 111" > "$S/done111.txt"
echo "all done 111"
