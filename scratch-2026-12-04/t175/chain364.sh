#!/bin/bash
# Runs batch 364 once batch 363 is done.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
while ! grep -q "checkall done 363" "$S/done363.txt" 2>/dev/null; do
    sleep 20
done
cd "$S/wt-land" || exit 1
c=$(git rev-parse --short HEAD)
bash "$S/runat_agent.sh" 364 "$S/wt-clear" "$c" wither-skulls wither wither-death
