#!/bin/bash
# Batch 1421 for CAL-704, started apart from the agent's shell so its time limit doesn't stop it.
set -u
export RIG_SLOTS=6
exec bash /c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/batch.sh 1421 \
    /c/Users/Ellio/.t3/worktrees/calcite/44be298c-78c2b74180654529 94a29204 \
    redstone-experiments redstone pistons receivers comparators sources comparator-place piston-pushes use \
    > /c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/log1421-cal704.txt 2>&1 < /dev/null
