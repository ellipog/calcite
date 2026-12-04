#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
cd "$S/wt-clear" || exit 1
git checkout -q --detach d58d28de || exit 1
perl ../debug403.pl || exit 1
for name in explorer-maps hero-gifts respawn-near raid-hurt raid-wave cure-kept cure fox-eat fox-kit fox-items watched-uses place use wither-death; do
    calx rig/runner/sessions.calx --config "$name" --trace > "$S/sess-$name.txt" 2>&1
    echo "session done" >> "$S/sess-$name.txt"
done
git checkout -q -- src/world/navigation.calx src/world/mob.calx
echo "all done"
