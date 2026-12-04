#!/bin/bash
# D930: commit fillbiome, then push. Run from anywhere.
set -eu
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
s=build/scratch/d533/t175
git fetch -q
if [ "$(git show origin/main:docs/decisions.md | grep -c '^| D930 ')" != "0" ]; then
    echo "D930 taken"
    exit 1
fi
grep -c '^| D930 ' docs/decisions.md
git add docs/decisions.md rig/README.md src/rig/session.calx src/server/commands.calx src/server/network.calx src/test/commands.calx src/protocol/play.calx src/server/level.calx src/world/chunk.calx
git -c user.name=Elliot -c user.email=elliotsaaen@hotmail.com commit -q -F $s/msg930.txt
git pull -q --rebase --autostash
git push -q
git log --oneline -1
