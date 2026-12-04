#!/bin/bash
# D893: commit the last item modifiers. Run from anywhere.
set -eu
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
s=build/scratch/d533/t175
git fetch -q
if [ "$(git show origin/main:docs/decisions.md | grep -c '^| D893 ')" != "0" ]; then
    echo "D893 taken"
    exit 1
fi
n=$(grep -n '^| D892 ' docs/decisions.md | cut -d: -f1)
sed -i "${n}r $s/c893dec.txt" docs/decisions.md
grep -c '^| D893 ' docs/decisions.md
perl $s/c893docs.pl
git add docs/decisions.md rig/README.md src/README.md src/rig/session.calx src/server/network.calx src/world/living.calx src/world/loot.calx src/world/mob.calx
git -c user.name=Elliot -c user.email=elliotsaaen@hotmail.com commit -q -F $s/msg893.txt
git pull -q --rebase --autostash
git push -q
git log --oneline -1
