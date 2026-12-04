#!/bin/bash
# Lands D1145 (CAL-369) on origin/main as one commit, in a fresh detached worktree, wt-land1145,
# made here and removed after: row369.txt alone, with DNUM made D1145.
set -eu
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
R=/c/Users/Ellio/Documents/GitHub/mc-server/calcite
W="$S/wt-land1145"
cd "$R" || exit 1
git fetch -q origin
base=$(git rev-parse origin/main)
if [ "$base" != "$(git rev-parse 45ef802e)" ]; then
    echo "main moved past 45ef802e; check by hand"
    exit 1
fi
git worktree add -q --detach "$W" "$base"
cd "$W" || exit 1
sed 's/^| DNUM |/| D1145 |/' "$S/row369.txt" >> docs/decisions.md
git add -A
git commit -q -m "D1145: a placement's copy of the world comes to the same as vanilla's writes into the level, and one reaching an unloaded chunk past checkLoaded fails (CAL-369)"
git log --oneline -2
git diff --stat HEAD~1 HEAD
