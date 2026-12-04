#!/bin/bash
# Runs batch 379 on wt-run2 once batch 378 is done, at wt-land's HEAD then: piglin-hunt again,
# which differed from its first tick in batch 376 where it had matched (D783), and piglins.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
while ! grep -q "checkall done 378" "$S/done378.txt" 2>/dev/null; do
    sleep 20
done
cd "$S/wt-land" || exit 1
c=$(git rev-parse --short HEAD)
bash "$S/runat_agent.sh" 379 "$S/wt-run2" "$c" piglin-hunt piglins
