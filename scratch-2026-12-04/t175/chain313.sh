#!/bin/bash
# After batch 312: batch 313, trial spawners' data in its codec's order and read by path where
# they hold several mobs, their mobs' preserved drops (CAL-458), and the spawner rules again.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until grep -q "chain done" "$S/done312.txt" 2>/dev/null; do sleep 20; done
bash "$S/runat_agent.sh" 313 "$S/wt-clear" "$1" trial-spawners vaults spawner-rules
echo "chain done" >> "$S/done313.txt"
