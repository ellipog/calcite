#!/bin/bash
# Runs verifyq.sh on each of the given commits in turn in the worktree WT, then puts the branch
# back. Nothing is deleted.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
WT=/c/Users/Ellio/.t3/worktrees/calcite/0148236f-fbe36f978fa3c06e
cd "$WT" || exit 1
for c in "$@"; do
    git checkout -q --detach "$c" || { echo "checkout failed: $c"; exit 1; }
    echo "=== $c $(git log --format=%s -1)"
    bash "$S/verifyq.sh" "$WT" 2>&1 | grep -v "^ok  "
done
git checkout -q cal-713-714-brains-goals
git log --oneline -1
