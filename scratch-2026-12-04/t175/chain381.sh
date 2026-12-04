#!/bin/bash
# Runs batch 381 on wt-run2 once batch 380 is done, at wt-land's HEAD then: piglin-hunt and
# piglin-crossbows with their summons a step apart.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
while ! grep -q "checkall done 380" "$S/done380.txt" 2>/dev/null; do
    sleep 20
done
cd "$S/wt-land" || exit 1
c=$(git rev-parse --short HEAD)
bash "$S/runat_agent.sh" 381 "$S/wt-run2" "$c" piglin-hunt piglin-crossbows
