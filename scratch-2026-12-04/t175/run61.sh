#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
cd "$S/wt-clear" || exit 1
for name in explorer-maps hero-gifts sulfur-cubes world-commands container-loot loot-hoppers enchanted dyed villagers; do
    calx rig/runner/sessions.calx --config "$name" --trace > "$S/sess-$name.txt" 2>&1
    echo "session done" >> "$S/sess-$name.txt"
done
echo "all done"
