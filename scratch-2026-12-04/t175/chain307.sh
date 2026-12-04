#!/bin/bash
# After batch 306: batch 307 on the CAL-350 debug commit, ride-save, both servers printing what
# their player ticket throttlers, tickets, holders and updates do from game time 320 to 328.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until grep -q "chain done" "$S/done306.txt" 2>/dev/null; do sleep 20; done
bash "$S/runat_agent.sh" 307 "$S/wt-clear" "$1" ride-save
echo "chain done" >> "$S/done307.txt"
