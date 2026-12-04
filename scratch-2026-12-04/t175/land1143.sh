#!/bin/bash
# Lands D1143 (CAL-476) on origin/main as one commit, in a fresh detached worktree, wt-land1143,
# made here and removed after: wt476's change (based on 7dd74be6, tip 8f929a4a) and row476.txt.
set -eu
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
R=/c/Users/Ellio/Documents/GitHub/mc-server/calcite
W="$S/wt-land1143"
cd "$R" || exit 1
git fetch -q origin
base=$(git rev-parse origin/main)
if [ "$base" != "$(git rev-parse 7dd74be6)" ]; then
    echo "main moved past 7dd74be6; check by hand"
    exit 1
fi
git worktree add -q --detach "$W" "$base"
cd "$W" || exit 1
git diff 7dd74be6 8f929a4a | git apply -3
cat "$S/row476.txt" >> docs/decisions.md
git add -A
git commit -q -m "D1143: a finished chunk keeps its biomes while a full chunk beside it may have its terrain made again (CAL-476)"
git log --oneline -2
git diff --stat HEAD~1 HEAD
