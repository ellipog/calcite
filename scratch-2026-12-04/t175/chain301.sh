#!/bin/bash
# After batch 300: batch 301 on 74857e61, the strider's RandomStrollGoal (CAL-454), with striders,
# strider-ride and fortress-spawns (CAL-437), the agent built from it.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until grep -q "chain done" "$S/done300.txt" 2>/dev/null; do sleep 20; done
bash "$S/runat_agent.sh" 301 "$S/wt-clear" 74857e61 striders strider-ride fortress-spawns
echo "chain done" >> "$S/done301.txt"
