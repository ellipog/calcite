#!/bin/bash
# Removes what D1132-D1134's landing leaves, all made in this session: the worktrees wt-land1134
# and wt422 and the branches cal-422-mob-tape and cal-391-angled-pull. wt391 is detached and kept
# until batch 410, which checks out a debug commit of cal-391-boat-angle, is done.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
R=/c/Users/Ellio/Documents/GitHub/mc-server/calcite
cd "$R" || exit 1
git -C "$S/wt391" checkout -q --detach
for w in wt-land1134 wt422; do
    git worktree remove --force "$S/$w" || true
done
git worktree prune
for w in wt-land1134 wt422; do
    if [ -d "$S/$w" ]; then
        rmdir -- "$S/$w" 2>/dev/null && echo "rmdir $w" || echo "left $w (not empty)"
    fi
done
git branch -D cal-422-mob-tape cal-391-angled-pull
if [ -d "$S/wt208" ]; then
    rmdir -- "$S/wt208" && echo "rmdir wt208" || echo "left wt208"
fi
git merge -q --ff-only origin/main && git log --oneline -1
git worktree list | cut -c1-140
