#!/bin/bash
# After chain 293's suite: batch 294, striders with riders traced once seated (CAL-419), the agent
# built from 9b6596c1.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until grep -q "chain done" "$S/done293.txt" 2>/dev/null; do sleep 20; done
bash "$S/runat_agent.sh" 294 "$S/wt-clear" 9b6596c1 striders
echo "chain done" >> "$S/done294.txt"
