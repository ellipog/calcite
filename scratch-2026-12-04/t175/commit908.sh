#!/bin/bash
# D908: commit recipe book placement. Run from anywhere.
set -eu
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
s=build/scratch/d533/t175
git fetch -q
if [ "$(git show origin/main:docs/decisions.md | grep -c '^| D908 ')" != "0" ]; then
    echo "D908 taken"
    exit 1
fi
grep -c '^| D908 ' docs/decisions.md
git add docs/decisions.md rig/README.md rig/runner/session_configs.calx rig/runner/sessions.calx rig/runner/tests/test_sessions.calx src/README.md src/protocol/play.calx src/rig/session.calx src/server/network.calx src/test/recipes.calx src/world/crafting.calx src/world/menu.calx src/world/recipes.calx src/world/stacked.calx
git -c user.name=Elliot -c user.email=elliotsaaen@hotmail.com commit -q -F $s/msg908.txt
git pull -q --rebase --autostash
git push -q
git log --oneline -1
