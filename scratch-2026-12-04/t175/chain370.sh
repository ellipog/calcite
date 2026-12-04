#!/bin/bash
# Runs batch 370 once batch 369 is done.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
while ! grep -q "checkall done 369" "$S/done369.txt" 2>/dev/null; do
    sleep 20
done
cd "$S/wt-land" || exit 1
c=$(git rev-parse --short HEAD)
bash "$S/runat_agent.sh" 370 "$S/wt-clear" "$c" allay-dupe allay-notes allays
