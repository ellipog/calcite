#!/bin/bash
# Lands D1142 (CAL-474) on origin/main as one commit, in a fresh detached worktree, wt-land1142,
# made here and removed after: wt474's change (based on 23f3d838, tip c277a4b0) and row474.txt.
set -eu
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
R=/c/Users/Ellio/Documents/GitHub/mc-server/calcite
W="$S/wt-land1142"
cd "$R" || exit 1
git fetch -q origin
base=$(git rev-parse origin/main)
if [ "$base" != "$(git rev-parse 35018456)" ]; then
    echo "main moved past 35018456; check by hand"
    exit 1
fi
git worktree add -q --detach "$W" "$base"
cd "$W" || exit 1
git diff 23f3d838 c277a4b0 | git apply -3
cat "$S/row474.txt" >> docs/decisions.md
git add -A
git commit -q -m "D1142: summon makes a marker, and dolphin-boats summons one before its dolphin (CAL-474)"
git log --oneline -2
git diff --stat HEAD~1 HEAD
