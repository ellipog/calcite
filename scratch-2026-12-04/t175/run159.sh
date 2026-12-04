#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until [ -f "$S/done158.txt" ]; do
    sleep 20
done
cd "$S/wt-clear" || exit 1
out="$S/sess159-adapter.txt"
git checkout -q --detach d5a5845a || { echo "checkout failed" > "$out"; exit 1; }
calx oracle/adapter.calx > "$out" 2>&1
echo "adapter built" >> "$out"
for name in wither-death nautilus-fight; do
    out="$S/sess159-$name.txt"
    calx rig/runner/sessions.calx --config "$name" --trace-controls > "$out" 2>&1
    echo "session done" >> "$out"
done
echo "all done 159" > "$S/done159.txt"
echo "all done 159"
