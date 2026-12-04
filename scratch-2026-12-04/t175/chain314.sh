#!/bin/bash
# After batch 313: batch 314, a spider's own push while climbing (CAL-460), with trial-spawners,
# the spider sessions, webs and structure-piece again (whose 103 in 312 against 39 may be
# vanilla's chunk race).
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until grep -q "chain done" "$S/done313.txt" 2>/dev/null; do sleep 20; done
bash "$S/runat_agent.sh" 314 "$S/wt-clear" "$1" trial-spawners spider spider-armadillo webs structure-piece
echo "chain done" >> "$S/done314.txt"
