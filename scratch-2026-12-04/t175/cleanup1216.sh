#!/bin/bash
# usage: cleanup1216.sh: removes the worktrees and local branches of the cards landed as D1587-D1612,
# each worktree only if it has no tracked changes (git worktree remove, no --force). Branch deletes
# are of local branches whose work is on main.
set -eu
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite || exit 1
T=C:/Users/Ellio/.t3/worktrees/calcite
S=C:/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
for p in "$T/11c344f5-0b6f337cb4b35552" "$T/737f3faa-d032a736695c6bb5" "$T/966dd27f-938d06bb5c76beec" "$T/b1de14b2-10f33757941b87cf" "$T/cal-764-rig" "$T/cal-765-rig" "$S/wt-bis3" "$S/wt-bis4"; do
    n=$(git -C "$p" status --porcelain | grep -v '^??' | wc -l)
    if [ "$n" = 0 ]; then
        git worktree remove "$p" && echo "removed $p"
    else
        echo "kept $p: $n tracked changes"
    fi
done
for b in cal-734-living-damage cal-759-nether-arrival cal-764-items-containers cal-765-loot-commands-data cal-807-805-protection cal-838-edge-worldgen land-stack-12 land-stack-13 land-stack-14 land-stack-15 land-stack-16; do
    git branch -D "$b" || true
done
git worktree prune
