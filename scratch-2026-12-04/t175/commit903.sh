#!/bin/bash
# D903: commit saved vehicles. Run from anywhere.
set -eu
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
s=build/scratch/d533/t175
git fetch -q
if [ "$(git show origin/main:docs/decisions.md | grep -c '^| D903 ')" != "0" ]; then
    echo "D903 taken"
    exit 1
fi
grep -c '^| D903 ' docs/decisions.md
git add docs/decisions.md rig/README.md src/README.md rig/runner/session_configs.calx rig/runner/sessions.calx rig/runner/tests/test_sessions.calx src/rig/session.calx src/server/network.calx src/world/entities.calx
git -c user.name=Elliot -c user.email=elliotsaaen@hotmail.com commit -q -F $s/msg903.txt
git pull -q --rebase --autostash
git push -q
git log --oneline -1
