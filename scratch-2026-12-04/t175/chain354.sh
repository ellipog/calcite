#!/bin/bash
# Runs batch 354 once batch 353 is done.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
while ! grep -q "checkall done 353" "$S/done353.txt" 2>/dev/null; do
    sleep 20
done
cd "$S/wt-land" || exit 1
c=$(git rev-parse --short HEAD)
bash "$S/runat_agent.sh" 354 "$S/wt-clear" "$c" cushions arrow-thorns hardcore death-bursts
