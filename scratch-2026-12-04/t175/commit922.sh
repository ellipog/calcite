#!/bin/bash
# D922: commit three world commands, then push. Run from anywhere.
set -eu
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
s=build/scratch/d533/t175
git fetch -q
if [ "$(git show origin/main:docs/decisions.md | grep -c '^| D922 ')" != "0" ]; then
    echo "D922 taken"
    exit 1
fi
grep -c '^| D922 ' docs/decisions.md
git add docs/decisions.md rig/README.md rig/runner/session_configs.calx rig/runner/sessions.calx rig/runner/tests/test_sessions.calx src/rig/session.calx src/server/commands.calx src/server/network.calx src/test/commands.calx
git -c user.name=Elliot -c user.email=elliotsaaen@hotmail.com commit -q -F $s/msg922.txt
git pull -q --rebase --autostash
git push -q
git log --oneline -1
