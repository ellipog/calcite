#!/bin/bash
# D927: commit recipe, then push. Run from anywhere.
set -eu
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
s=build/scratch/d533/t175
git fetch -q
if [ "$(git show origin/main:docs/decisions.md | grep -c '^| D927 ')" != "0" ]; then
    echo "D927 taken"
    exit 1
fi
grep -c '^| D927 ' docs/decisions.md
git add docs/decisions.md rig/README.md src/command/dispatcher.calx src/protocol/play.calx src/rig/session.calx src/server/commands.calx src/server/network.calx src/test/commands.calx src/world/recipes.calx
git -c user.name=Elliot -c user.email=elliotsaaen@hotmail.com commit -q -F $s/msg927.txt
git pull -q --rebase --autostash
git push -q
git log --oneline -1
