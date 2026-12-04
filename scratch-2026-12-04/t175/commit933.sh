#!/bin/bash
# D933: commit team, then push. Run from anywhere.
set -eu
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
s=build/scratch/d533/t175
git fetch -q
if [ "$(git show origin/main:docs/decisions.md | grep -c '^| D933 ')" != "0" ]; then
    echo "D933 taken"
    exit 1
fi
grep -c '^| D933 ' docs/decisions.md
git add docs/decisions.md rig/README.md src/rig/session.calx src/server/commands.calx src/server/network.calx src/test/commands.calx src/command/dispatcher.calx src/world/scoreboard.calx src/server/waypoints.calx
git -c user.name=Elliot -c user.email=elliotsaaen@hotmail.com commit -q -F $s/msg933.txt
git pull -q --rebase --autostash
git push -q
git log --oneline -1
