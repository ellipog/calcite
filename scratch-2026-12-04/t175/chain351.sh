#!/bin/bash
# Runs batch 351 once batch 350 is done.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
while ! grep -q "checkall done 350" "$S/done350.txt" 2>/dev/null; do
    sleep 20
done
cd "$S/wt-land" || exit 1
c=$(git rev-parse --short HEAD)
bash "$S/runat_agent.sh" 351 "$S/wt-clear" "$c" campfire-cook use_items guardian-squid shulker-split arrow-thorns
