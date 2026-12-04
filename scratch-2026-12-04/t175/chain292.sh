#!/bin/bash
# After batch 291: batch 292 with the agent built from 9482ffc3: ride-save with each level's
# tickets in tickets.txt (CAL-350), place-commands with each mob's memories in memories.txt
# (CAL-438).
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until grep -q "checkall done 291" "$S/done291.txt" 2>/dev/null; do sleep 20; done
bash "$S/runat_agent.sh" 292 "$S/wt-clear" 9482ffc3 ride-save place-commands
echo "chain done" >> "$S/done292.txt"
