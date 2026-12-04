#!/bin/bash
# usage: twice398.sh AFTER WORKTREE COMMIT
# Waits for batch AFTER's checkall, then runs respawn-later twice at COMMIT in WORKTREE (batches
# 449 and 450), keeping each run's tickets.txt as tickets449-SIDE.txt and tickets450-SIDE.txt.
# Nothing is deleted.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
after="$1"
wt="$2"
commit="$3"
until [ -f "$S/done$after.txt" ] && grep -q "checkall done $after" "$S/done$after.txt"; do sleep 30; done
for tag in 449 450; do
    bash "$S/runat_agent.sh" "$tag" "$wt" "$commit" respawn-later
    for side in vanilla calcite; do
        cp "$wt/build/rig/sessions/respawn-later/$side/tickets.txt" "$S/tickets$tag-$side.txt"
    done
    grep "^done" "$S/done$tag.txt"
done
