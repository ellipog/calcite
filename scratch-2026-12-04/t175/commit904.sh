#!/bin/bash
# D904: commit tape sites. Run from anywhere.
set -eu
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
s=build/scratch/d533/t175
git fetch -q
if [ "$(git show origin/main:docs/decisions.md | grep -c '^| D904 ')" != "0" ]; then
    echo "D904 taken"
    exit 1
fi
grep -c '^| D904 ' docs/decisions.md
git add docs/decisions.md rig/README.md src/README.md src/random/taped.calx src/server/level.calx src/server/network.calx
git -c user.name=Elliot -c user.email=elliotsaaen@hotmail.com commit -q -F $s/msg904.txt
git pull -q --rebase --autostash
git push -q
git log --oneline -1
