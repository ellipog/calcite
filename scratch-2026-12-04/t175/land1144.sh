#!/bin/bash
# Lands D1144 (CAL-376) on origin/main as one commit, in a fresh detached worktree, wt-land1144,
# made here and removed after: wt376's change (based on cc74ffb3, tip da53d77c) and row376.txt.
set -eu
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
R=/c/Users/Ellio/Documents/GitHub/mc-server/calcite
W="$S/wt-land1144"
cd "$R" || exit 1
git fetch -q origin
base=$(git rev-parse origin/main)
if [ "$base" != "$(git rev-parse 6ab7ea65)" ]; then
    echo "main moved past 6ab7ea65; check by hand"
    exit 1
fi
git worktree add -q --detach "$W" "$base"
cd "$W" || exit 1
git diff cc74ffb3 da53d77c | git apply -3
cat "$S/row376.txt" >> docs/decisions.md
git add -A
git commit -q -m "D1144: block-based game tests run, test environments are set up and torn down, and the test instance block works from its screen (CAL-376)"
git log --oneline -2
git diff --stat HEAD~1 HEAD
