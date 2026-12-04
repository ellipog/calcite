#!/bin/bash
# Lands D1135 (CAL-206) on origin/main as one commit, in a fresh detached worktree, wt-land1135,
# made here and removed after: wt206's files (based on a777ef76, its tip the README too) and
# row206.txt as its decisions row.
set -eu
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
R=/c/Users/Ellio/Documents/GitHub/mc-server/calcite
W="$S/wt-land1135"
cd "$R" || exit 1
git fetch -q origin
base=$(git rev-parse origin/main)
if [ "$base" != "$(git rev-parse ee5579e4)" ]; then
    echo "main moved past ee5579e4; check by hand"
    exit 1
fi
tip=$(git -C "$S/wt206" rev-parse HEAD)
git worktree add -q --detach "$W" "$base"
cd "$W" || exit 1
git diff a777ef76 "$tip" -- . ':!docs/decisions.md' | git apply -3
cat "$S/row206.txt" >> docs/decisions.md
git add -A
git commit -q -m "D1135: YieldJobSite asks its level for the other villager's path (CAL-206)"
git log --oneline -2
tail -n 2 docs/decisions.md | cut -c1-40
git diff --stat HEAD~1 HEAD
