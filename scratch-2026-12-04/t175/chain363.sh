#!/bin/bash
# Runs batch 363 once batch 362 is done.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
while ! grep -q "checkall done 362" "$S/done362.txt" 2>/dev/null; do
    sleep 20
done
cd "$S/wt-land" || exit 1
c=$(git rev-parse --short HEAD)
bash "$S/runat_agent.sh" 363 "$S/wt-clear" "$c" clicks fortress-spawns caves spawner-rules
