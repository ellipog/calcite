#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
cd "$S/wt-clear" || exit 1
git status --short | head -5
git checkout -q --detach 1c3d4eac || exit 1
for name in lectern-menu path-placed detector-carts cart-spill piglin-guard wind-deflect hopper-cart-menu command-edit wind-thorns mob-burst death-bursts breed use-items path-dirt minecarts chest-minecarts piglins use-containers boats throws snowballs thorns mace zombie-loot death; do
    calx rig/runner/sessions.calx --config "$name" --trace > "$S/sess92-$name.txt" 2>&1
    echo "session done" >> "$S/sess92-$name.txt"
done
for sha in 3b7ac72d 8d86a8f4; do
    git checkout -q --detach "$sha" || exit 1
    calx rig/runner/sessions.calx --config tickers --trace --tape > "$S/sess92-tickers-$sha.txt" 2>&1
    echo "session done" >> "$S/sess92-tickers-$sha.txt"
done
echo "all done 92"
