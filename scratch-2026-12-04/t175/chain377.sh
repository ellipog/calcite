#!/bin/bash
# Runs batch 377 on wt-run2 once batch 376 is done, at wt-land's HEAD then: a rider kept out of
# portals (adv-reach), and the sessions portals and pearls touch.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
while ! grep -q "checkall done 376" "$S/done376.txt" 2>/dev/null; do
    sleep 20
done
cd "$S/wt-land" || exit 1
c=$(git rev-parse --short HEAD)
bash "$S/runat_agent.sh" 377 "$S/wt-run2" "$c" adv-reach end gateways throws portal-piglins portal-carts
