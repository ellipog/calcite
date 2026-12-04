#!/bin/bash
# Removes the worktrees and branches of D1129-D1131's work, now on main: wt208, wt318, wt409,
# wt-stack and wt-land1131, all made in this session. A folder git can't delete is left empty and
# taken out with rmdir.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
R=/c/Users/Ellio/Documents/GitHub/mc-server/calcite
cd "$R" || exit 1
for w in wt208 wt318 wt409 wt-stack wt-land1131; do
    git worktree remove --force "$S/$w" 2>/dev/null || true
done
git worktree prune
for w in wt208 wt318 wt409 wt-stack wt-land1131; do
    if [ -d "$S/$w" ]; then
        rmdir -- "$S/$w" 2>/dev/null && echo "rmdir $w" || echo "left $w (not empty)"
    fi
done
for b in cal-208-bred-trace cal-318-bastion-mobs-whole cal-409-trap-grass-draw stack-1131; do
    git branch -D "$b"
done
git worktree list | cut -c1-140
