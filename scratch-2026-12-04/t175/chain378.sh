#!/bin/bash
# Runs batch 378 on wt-run2 once batch 377 is done, at wt-land's HEAD then: place feature's
# feature given whole read as it's parsed (place-commands), and the sessions features touch.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
while ! grep -q "checkall done 377" "$S/done377.txt" 2>/dev/null; do
    sleep 20
done
cd "$S/wt-land" || exit 1
c=$(git rev-parse --short HEAD)
bash "$S/runat_agent.sh" 378 "$S/wt-run2" "$c" place-commands clear component-predicates
