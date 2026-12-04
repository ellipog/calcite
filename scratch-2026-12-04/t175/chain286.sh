#!/bin/bash
# After the running chain: batch 286 on the CAL-290 landing commit with the CAL-438 fix on top,
# then the suite on it, then batch 281 again with its own agent (CAL-383, CAL-350).
set -u
export PATH=/c/Users/Ellio/Documents/GitHub/mc-server/calx/build/compiler/windows:$PATH
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until grep -q "all chains done" "$S/done_chain.txt" 2>/dev/null; do sleep 20; done
bash "$S/runat.sh" 286 "$S/wt-clear" ec4def5e village-cats place-commands structure-piece fortress-spawns death-bursts
if grep -q "checks passed" "$S/done286.txt"; then
    echo "suite start" >> "$S/done286.txt"
    bash "$S/checks_at.sh" "$S/wt-clear" > "$S/suite286.txt" 2>&1
    echo "suite done" >> "$S/done286.txt"
fi
bash "$S/runat_agent.sh" 281b "$S/wt-clear" e084d07c7b95195d1c457e4c0ee62d80adbdfbca select end gateways eggs talk tp-dimension fight-respawn ride-save
echo "chain done" >> "$S/done286.txt"
