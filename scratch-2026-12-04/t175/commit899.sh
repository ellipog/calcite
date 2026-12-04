#!/bin/bash
# D899: commit equal command nodes merged. Run from anywhere.
set -eu
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
s=build/scratch/d533/t175
git fetch -q
if [ "$(git show origin/main:docs/decisions.md | grep -c '^| D899 ')" != "0" ]; then
    echo "D899 taken"
    exit 1
fi
n=$(grep -n '^| D898 ' docs/decisions.md | cut -d: -f1)
sed -i "${n}r $s/c899dec.txt" docs/decisions.md
grep -c '^| D899 ' docs/decisions.md
perl $s/c899docs.pl
git add docs/decisions.md oracle/datagen/README.md src/README.md rig/differences/own-commands.md oracle/vanilla-adapter/src/calcite/rig/vanilla/CommandTree.java oracle/datagen/calx_tables.calx src/command/tree.calx src/command/dispatcher.calx src/server/commands.calx src/server/network.calx src/test/commands.calx src/test/play.calx
git -c user.name=Elliot -c user.email=elliotsaaen@hotmail.com commit -q -F $s/msg899.txt
git pull -q --rebase --autostash
git push -q
git log --oneline -1
