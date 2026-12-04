#!/bin/bash
# After batch 314: batch 315, a trial spawner's players and mobs in HashSet order (CAL-461).
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until grep -q "chain done" "$S/done314.txt" 2>/dev/null; do sleep 20; done
bash "$S/runat_agent.sh" 315 "$S/wt-clear" "$1" trial-spawners
echo "chain done" >> "$S/done315.txt"
