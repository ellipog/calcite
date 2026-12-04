#!/bin/bash
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
cd "$1" || exit 1
for t in src/test/block_entity_ticks.calx src/test/block_entity_updates.calx src/test/block_updates.calx src/test/block_use.calx src/test/comparators.calx src/test/drops.calx src/test/explosion.calx src/test/flowing.calx src/test/item_use.calx src/test/level.calx src/test/pistons.calx src/test/placing.calx src/test/random_ticks.calx src/test/receivers.calx src/test/redstone.calx src/test/sources.calx src/test/tnt.calx src/test/water_blocks.calx src/test/experience_orb.calx src/test/goals.calx src/test/item_entity.calx src/test/living.calx src/test/mob.calx src/test/navigation.calx; do
    out=$(calx check "$t" 2>&1)
    if [ -n "$out" ]; then
        echo "== $t"
        echo "$out" | head -10
    fi
done
echo "checked"
