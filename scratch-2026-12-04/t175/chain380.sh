#!/bin/bash
# Runs batch 380 on wt-run2 once batch 379 is done, at wt-land's HEAD then: damage hurting an
# ender dragon (dragon-quench), and piglin-crossbows again, whose summons split a tick in 374.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
while ! grep -q "checkall done 379" "$S/done379.txt" 2>/dev/null; do
    sleep 20
done
cd "$S/wt-land" || exit 1
c=$(git rev-parse --short HEAD)
bash "$S/runat_agent.sh" 380 "$S/wt-run2" "$c" dragon-quench piglin-crossbows dragon-breath dragon-parts
