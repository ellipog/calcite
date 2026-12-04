#!/bin/bash
# D907: commit a mob's changed-block effects. Run from anywhere.
set -eu
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
s=build/scratch/d533/t175
git fetch -q
if [ "$(git show origin/main:docs/decisions.md | grep -c '^| D907 ')" != "0" ]; then
    echo "D907 taken"
    exit 1
fi
grep -c '^| D907 ' docs/decisions.md
git add docs/decisions.md rig/README.md src/server/network.calx
git -c user.name=Elliot -c user.email=elliotsaaen@hotmail.com commit -q -F $s/msg907.txt
git pull -q --rebase --autostash
git push -q
git log --oneline -1
