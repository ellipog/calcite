#!/bin/bash
# After chain 286 (its batch 281b): batch 288 on the top of the landing stack, with the agent
# built from it: CAL-438's placed villagers, CAL-437's goals, death-bursts again, and CAL-419's
# rider traces; then the suite on it.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until grep -q "chain done" "$S/done286.txt" 2>/dev/null; do sleep 20; done
bash "$S/runat_agent.sh" 288 "$S/wt-clear" b5e92bd3 village-cats place-commands structure-piece fortress-spawns death-bursts striders strider-ride
if grep -q "checks passed" "$S/done288.txt"; then
    echo "suite start" >> "$S/done288.txt"
    bash "$S/checks_at.sh" "$S/wt-clear" > "$S/suite288.txt" 2>&1
    echo "suite done" >> "$S/done288.txt"
fi
echo "chain done" >> "$S/done288.txt"
