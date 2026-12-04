#!/bin/bash
# D1046 and D1047: camels, camel husks and sniffers (CAL-207), committed in wt-land, unpushed.
set -eu
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
cd "$S/wt-land" || exit 1
git fetch -q
for d in D1046 D1047; do
    if [ "$(git show origin/main:docs/decisions.md | grep -c "^| $d ")" != "0" ]; then
        echo "$d taken"
        exit 1
    fi
done
if [ "$(git rev-parse HEAD)" != "$(git rev-parse origin/main)" ]; then
    echo "main moved"
    exit 1
fi
cat "$S/row1046.txt" >> docs/decisions.md
cat "$S/row1047.txt" >> docs/decisions.md
git add docs/decisions.md rig/runner/session_configs.calx rig/runner/sessions.calx rig/runner/tests/test_sessions.calx src/rig/session.calx src/server/level.calx src/server/network.calx src/test/drops.calx src/test/goals.calx src/test/mob.calx src/test/natural.calx src/world/block_level.calx src/world/block_updates.calx src/world/brain.calx src/world/entities.calx src/world/entity_data.calx src/world/experience_orb.calx src/world/goals.calx src/world/living.calx src/world/loot.calx src/world/mob.calx src/world/natural.calx src/world/navigation.calx
git -c user.name=Elliot -c user.email=elliotsaaen@hotmail.com commit -q -m "Add camels, camel husks and sniffers (CAL-207)"
git log --oneline -1
git status --short
