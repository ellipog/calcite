#!/bin/bash
# D916: commit maps. Run from anywhere.
set -eu
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
s=build/scratch/d533/t175
git fetch -q
if [ "$(git show origin/main:docs/decisions.md | grep -c '^| D916 ')" != "0" ]; then
    echo "D916 taken"
    exit 1
fi
grep -c '^| D916 ' docs/decisions.md
git add docs/decisions.md oracle/datagen/block_tables.calx oracle/vanilla-adapter/src/calcite/rig/vanilla/BlockFlags.java rig/README.md rig/runner/session_configs.calx rig/runner/session_data.calx rig/runner/sessions.calx rig/runner/tests/test_sessions.calx src/README.md src/protocol/play.calx src/rig/session.calx src/server/network.calx src/server/play.calx src/world/block_facts.calx src/world/entities.calx src/world/lodestone.calx src/world/maps.calx
git -c user.name=Elliot -c user.email=elliotsaaen@hotmail.com commit -q -F $s/msg916.txt
git pull -q --rebase --autostash
git push -q
git log --oneline -1
