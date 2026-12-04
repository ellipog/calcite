#!/bin/bash
# After batch 285: batch 281 again (CAL-383, CAL-350), with the agent built from its own commit,
# since its sessions pass the agent `chat`.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until grep -q "chain done" "$S/done285.txt" 2>/dev/null; do sleep 20; done
bash "$S/runat_agent.sh" 281b "$S/wt-clear" e084d07c7b95195d1c457e4c0ee62d80adbdfbca select end gateways eggs talk tp-dimension fight-respawn ride-save
echo "chain done" >> "$S/done281b.txt"
