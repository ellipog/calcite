#!/bin/bash
# Runs batch 350, cushions, once batch 349 is done.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
while ! grep -q "checkall done 349" "$S/done349.txt" 2>/dev/null; do
    sleep 20
done
cd "$S/wt-land" || exit 1
c=$(git rev-parse --short HEAD)
bash "$S/runat_agent.sh" 350 "$S/wt-clear" "$c" cushions
