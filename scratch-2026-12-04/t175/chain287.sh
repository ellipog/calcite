#!/bin/bash
# After chain 286: batch 287 on the rider traces (CAL-419), with the agent built from it.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until grep -q "chain done" "$S/done286.txt" 2>/dev/null; do sleep 20; done
bash "$S/runat_agent.sh" 287 "$S/wt-clear" b9bc883f striders strider-ride
echo "chain done" >> "$S/done287.txt"
