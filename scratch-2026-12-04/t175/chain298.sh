#!/bin/bash
# After the CAL-297 replay: batch 298, place-commands with the mobs' near lists in memories.txt
# (CAL-438), and striders with riders traced once seated (CAL-419), the agent built from 8fadd12e.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until grep -q "chain done\|build failed" "$S/done297.txt" 2>/dev/null; do sleep 20; done
bash "$S/runat_agent.sh" 298 "$S/wt-clear" 8fadd12e place-commands striders
echo "chain done" >> "$S/done298.txt"
