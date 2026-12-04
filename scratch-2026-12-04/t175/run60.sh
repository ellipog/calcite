#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
cd "$S/wt-clear" || exit 1
for name in sulfur-dispense dispensers tnt dispense-shears-skulls shearing; do
    calx rig/runner/sessions.calx --config "$name" --trace > "$S/sess-$name.txt" 2>&1
    echo "session done" >> "$S/sess-$name.txt"
done
echo "all done"
for name in wither-death; do
    calx rig/runner/sessions.calx --config "$name" --trace-controls > "$S/sess-$name.txt" 2>&1
    echo "session done" >> "$S/sess-$name.txt"
done
echo "trace done"
