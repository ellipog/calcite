#!/bin/bash
# D917: commit cartography locally, no push. Run from anywhere.
set -eu
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
s=build/scratch/d533/t175
git fetch -q
if [ "$(git show origin/main:docs/decisions.md | grep -c '^| D917 ')" != "0" ]; then
    echo "D917 taken"
    exit 1
fi
grep -c '^| D917 ' docs/decisions.md
git add docs/decisions.md rig/README.md rig/runner/session_configs.calx rig/runner/sessions.calx rig/runner/tests/test_sessions.calx src/README.md src/rig/session.calx src/server/network.calx src/test/menu.calx src/world/anvil.calx src/world/block_use.calx src/world/containers.calx src/world/crafting.calx src/world/maps.calx src/world/menu.calx
git -c user.name=Elliot -c user.email=elliotsaaen@hotmail.com commit -q -F $s/msg917.txt
git log --oneline -1
