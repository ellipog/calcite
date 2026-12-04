#!/bin/bash
# usage: chain282.sh STACK_COMMIT
# Batch 282 (CAL-398's respawn-near, CAL-300's mounted and steered, CAL-413's spawner-gear) in wt-clear.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
bash "$S/runat.sh" 282 "$S/wt-clear" "$1" respawn-near mounted steered spawner-gear death-bursts cram portal-piglins place-commands
echo "chain done" >> "$S/done282.txt"
