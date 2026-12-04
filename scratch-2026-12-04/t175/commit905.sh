#!/bin/bash
# D905: commit stacks read through codecs. Run from anywhere.
set -eu
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
s=build/scratch/d533/t175
git fetch -q
if [ "$(git show origin/main:docs/decisions.md | grep -c '^| D905 ')" != "0" ]; then
    echo "D905 taken"
    exit 1
fi
grep -c '^| D905 ' docs/decisions.md
git add docs/decisions.md rig/README.md src/README.md src/rig/session.calx src/server/network.calx
git -c user.name=Elliot -c user.email=elliotsaaen@hotmail.com commit -q -F $s/msg905.txt
git pull -q --rebase --autostash
git push -q
git log --oneline -1
