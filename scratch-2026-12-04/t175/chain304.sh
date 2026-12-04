#!/bin/bash
# After batch 303: batch 304 on 398a38be, a nautilus's bubbles drawn for after its push (CAL-420),
# with the nautilus sessions, the agent built from it.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until grep -q "chain done" "$S/done303.txt" 2>/dev/null; do sleep 20; done
bash "$S/runat_agent.sh" 304 "$S/wt-clear" 398a38be nautilus-fight nautilus-breed nautilus-ride dolphin-nautilus nautiluses zombie-nautiluses
echo "chain done" >> "$S/done304.txt"
