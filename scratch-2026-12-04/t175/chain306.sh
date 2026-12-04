#!/bin/bash
# After batch 305: batch 306 on 6a44e777 (main, without the bubble change), dolphin-nautilus, to
# tell whether its 4 head turns in batch 304 come from the bubble change (CAL-420).
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until grep -q "chain done" "$S/done305.txt" 2>/dev/null; do sleep 20; done
bash "$S/runat_agent.sh" 306 "$S/wt-clear" 6a44e777 dolphin-nautilus
echo "chain done" >> "$S/done306.txt"
