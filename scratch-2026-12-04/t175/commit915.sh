#!/bin/bash
# D915: commit loot to come for hoppers. Run from anywhere.
set -eu
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
s=build/scratch/d533/t175
git fetch -q
if [ "$(git show origin/main:docs/decisions.md | grep -c '^| D915 ')" != "0" ]; then
    echo "D915 taken"
    exit 1
fi
grep -c '^| D915 ' docs/decisions.md
git add docs/decisions.md rig/README.md rig/runner/session_configs.calx rig/runner/sessions.calx rig/runner/tests/test_sessions.calx src/README.md src/rig/session.calx src/server/level.calx src/test/block_entity_ticks.calx src/world/block_level.calx src/world/container_loot.calx src/world/hopper.calx
git -c user.name=Elliot -c user.email=elliotsaaen@hotmail.com commit -q -F $s/msg915.txt
git pull -q --rebase --autostash
git push -q
git log --oneline -1
