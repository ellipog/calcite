#!/bin/bash
# Runs batch 384 on wt-clear once batch 382 is done, at wt-land's HEAD then: the three sessions
# 382 lost to files held by 375's leftover world-commands (system error 32).
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
while ! grep -q "checkall done 382" "$S/done382.txt" 2>/dev/null; do
    sleep 20
done
cd "$S/wt-land" || exit 1
c=$(git rev-parse --short HEAD)
bash "$S/runat_agent.sh" 384 "$S/wt-clear" "$c" village-cats villagers locate
