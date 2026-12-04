#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until [ -f "$S/done103.txt" ]; do
    sleep 20
done
cd "$S/wt-clear" || exit 1
git checkout -q --detach 8df82875 || exit 1
for name in place-commands structure-piece; do
    calx rig/runner/sessions.calx --config "$name" --trace --tape > "$S/sess104-$name.txt" 2>&1
    echo "session done" >> "$S/sess104-$name.txt"
done
echo "all done 104" > "$S/done104.txt"
echo "all done 104"
