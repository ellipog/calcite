#!/bin/bash
# D918: commit clear and item predicates, then push. Run from anywhere.
set -eu
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
s=build/scratch/d533/t175
git fetch -q
if [ "$(git show origin/main:docs/decisions.md | grep -c '^| D918 ')" != "0" ]; then
    echo "D918 taken"
    exit 1
fi
grep -c '^| D918 ' docs/decisions.md
git add docs/decisions.md rig/README.md src/README.md rig/runner/session_configs.calx rig/runner/sessions.calx rig/runner/tests/test_sessions.calx src/command/dispatcher.calx src/command/item_test.calx src/registry/components.calx src/rig/session.calx src/server/commands.calx src/server/network.calx src/world/loot.calx src/world/menu.calx src/test/commands.calx
git -c user.name=Elliot -c user.email=elliotsaaen@hotmail.com commit -q -F $s/msg918.txt
git pull -q --rebase --autostash
git push -q
git log --oneline -1
