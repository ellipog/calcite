#!/bin/bash
# usage: chain280.sh STACK_COMMIT
# Batch 280 (CAL-413, CAL-259, CAL-279, CAL-445's honey, CAL-448's spawning) in wt-clear.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
bash "$S/runat.sh" 280 "$S/wt-clear" "$1" spawner-gear spawners spawner-rules spawner-cart death-bursts death fight-respawn nautilus-fight piston-pushes portal-piglins fortress-spawns explorer-maps
echo "chain done" >> "$S/done280.txt"
