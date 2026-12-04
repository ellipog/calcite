#!/bin/bash
# Lands D1138 (CAL-252) on origin/main as one commit, in a fresh detached worktree, wt-land1138,
# made here and removed after: wt252b's change (based on 2722b38b, tip 3957e4a3) and row252.txt.
set -eu
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
R=/c/Users/Ellio/Documents/GitHub/mc-server/calcite
W="$S/wt-land1138"
cd "$R" || exit 1
git fetch -q origin
base=$(git rev-parse origin/main)
if [ "$base" != "$(git rev-parse 2722b38b)" ]; then
    echo "main moved past 2722b38b; check by hand"
    exit 1
fi
git worktree add -q --detach "$W" "$base"
cd "$W" || exit 1
git diff 2722b38b 3957e4a3 | git apply -3
cat "$S/row252.txt" >> docs/decisions.md
git add -A
git commit -q -m "D1138: light spread inside a section marks the sections about each block it sets (CAL-252)"
git log --oneline -2
git diff --stat HEAD~1 HEAD
