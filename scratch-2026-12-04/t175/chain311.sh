#!/bin/bash
# After batch 310: batch 311, vaults ticking too (CAL-458).
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until grep -q "chain done" "$S/done310.txt" 2>/dev/null; do sleep 20; done
bash "$S/runat_agent.sh" 311 "$S/wt-clear" "$1" vaults trial-spawners structure-piece
echo "chain done" >> "$S/done311.txt"
