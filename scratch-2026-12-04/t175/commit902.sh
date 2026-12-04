#!/bin/bash
# D902: commit kept light for ticking chunks. Run from anywhere.
set -eu
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
s=build/scratch/d533/t175
git fetch -q
if [ "$(git show origin/main:docs/decisions.md | grep -c '^| D902 ')" != "0" ]; then
    echo "D902 taken"
    exit 1
fi
grep -c '^| D902 ' docs/decisions.md
git add docs/decisions.md src/README.md src/server/level.calx
git -c user.name=Elliot -c user.email=elliotsaaen@hotmail.com commit -q -F $s/msg902.txt
git pull -q --rebase --autostash
git push -q
git log --oneline -1
