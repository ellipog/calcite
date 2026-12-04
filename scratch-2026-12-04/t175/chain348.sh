#!/bin/bash
# Runs batch 348, potent-sulfur, once chain345's last batch is done.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
while ! grep -q "chain done" "$S/done347.txt" 2>/dev/null; do
    sleep 20
done
cd "$S/wt-land" || exit 1
c=$(git rev-parse --short HEAD)
bash "$S/runat_agent.sh" 348 "$S/wt-clear" "$c" potent-sulfur
