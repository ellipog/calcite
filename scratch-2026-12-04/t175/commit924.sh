#!/bin/bash
# D924: commit swing, then push. Run from anywhere.
set -eu
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
s=build/scratch/d533/t175
git fetch -q
if [ "$(git show origin/main:docs/decisions.md | grep -c '^| D924 ')" != "0" ]; then
    echo "D924 taken"
    exit 1
fi
grep -c '^| D924 ' docs/decisions.md
git add docs/decisions.md rig/README.md src/command/dispatcher.calx src/rig/session.calx src/server/commands.calx src/server/network.calx src/test/commands.calx src/world/living.calx src/world/mob.calx
git -c user.name=Elliot -c user.email=elliotsaaen@hotmail.com commit -q -F $s/msg924.txt
git pull -q --rebase --autostash
git push -q
git log --oneline -1
