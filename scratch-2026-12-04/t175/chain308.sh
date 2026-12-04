#!/bin/bash
# After batch 307: batch 308, the bubble fix on main, dolphin-nautilus twice and nautilus-fight.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until grep -q "chain done" "$S/done307.txt" 2>/dev/null; do sleep 20; done
bash "$S/runat_agent.sh" 308 "$S/wt-clear" "$1" dolphin-nautilus nautilus-fight
cp "$S/sess308-dolphin-nautilus.txt" "$S/sess308-dolphin-nautilus-1.txt"
bash "$S/runat_agent.sh" 309 "$S/wt-clear" "$1" dolphin-nautilus
echo "chain done" >> "$S/done309.txt"
