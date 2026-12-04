#!/bin/bash
# D879: commit brewing. Run from anywhere.
set -eu
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
s=build/scratch/d533/t175
git fetch -q
if [ "$(git show origin/main:docs/decisions.md | grep -c '^| D879 ')" != "0" ]; then
    echo "D879 taken"
    exit 1
fi
n=$(grep -n '^| D878 ' docs/decisions.md | cut -d: -f1)
sed -i "${n}r $s/c879dec.txt" docs/decisions.md
grep -c '^| D879 ' docs/decisions.md
perl $s/c879readme.pl
git add docs/decisions.md rig/README.md rig/runner/session_configs.calx rig/runner/sessions.calx rig/runner/tests/test_sessions.calx src/rig/session.calx src/server/level.calx src/server/network.calx src/test/menu.calx src/world/block_entity_ticks.calx src/world/block_use.calx src/world/brewing.calx src/world/containers.calx src/world/loot.calx src/world/menu.calx src/world/recipes.calx src/worldgen/block_entities.calx
git -c user.name=Elliot -c user.email=elliotsaaen@hotmail.com commit -q -F $s/msg879.txt
git pull -q --rebase --autostash
git push -q
git log --oneline -1
