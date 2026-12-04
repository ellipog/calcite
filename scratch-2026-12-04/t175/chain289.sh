#!/bin/bash
# One chain, nothing else beside it: batch 288 on the top of the landing stack with its own agent
# (CAL-438, CAL-437, death-bursts, CAL-419's rider traces), the suite on it, then batch 281 again
# with its own agent (CAL-383, CAL-350).
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
bash "$S/runat_agent.sh" 288 "$S/wt-clear" b5e92bd3 village-cats place-commands structure-piece fortress-spawns death-bursts striders strider-ride
if grep -q "checks passed" "$S/done288.txt"; then
    echo "suite start" >> "$S/done288.txt"
    bash "$S/checks_at.sh" "$S/wt-clear" > "$S/suite288.txt" 2>&1
    echo "suite done" >> "$S/done288.txt"
fi
bash "$S/runat_agent.sh" 281b "$S/wt-clear" e084d07c7b95195d1c457e4c0ee62d80adbdfbca select end gateways eggs talk tp-dimension fight-respawn ride-save
echo "chain done" >> "$S/done289.txt"
