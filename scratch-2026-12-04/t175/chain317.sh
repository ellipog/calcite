#!/bin/bash
# After batch 316: batch 317, trial-pair, a trial spawner with two players (CAL-462).
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until grep -q "checkall done 316" "$S/done316.txt" 2>/dev/null; do sleep 20; done
bash "$S/runat_agent.sh" 317 "$S/wt-clear" "$1" trial-pair
echo "chain done" >> "$S/done317.txt"
