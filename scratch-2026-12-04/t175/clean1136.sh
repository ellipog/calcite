#!/bin/bash
# Removes what D1136's landing leaves, both made in this session: the worktrees wt-land1136 and
# wt411 and the branch cal-411-flying-stable, then brings the main checkout to origin/main.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
R=/c/Users/Ellio/Documents/GitHub/mc-server/calcite
cd "$R" || exit 1
for w in wt-land1136 wt411; do
    git worktree remove --force "$S/$w" || true
done
git worktree prune
for w in wt-land1136 wt411; do
    if [ -d "$S/$w" ]; then
        rmdir -- "$S/$w" 2>/dev/null && echo "rmdir $w" || echo "left $w (not empty)"
    fi
done
git branch -D cal-411-flying-stable
git merge -q --ff-only origin/main && git log --oneline -1
