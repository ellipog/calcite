#!/bin/bash
# After batch 311: batch 312, trial spawners with mob spawning on, ominous item spawners
# (CAL-458, CAL-459), the vaults' key sounds, and structure-piece for setChanged.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until grep -q "chain done" "$S/done311.txt" 2>/dev/null; do sleep 20; done
bash "$S/runat_agent.sh" 312 "$S/wt-clear" "$1" trial-spawners vaults spawners structure-piece
echo "chain done" >> "$S/done312.txt"
