#!/bin/bash
# Runs batch 373 once batch 372 is done, at wt-land's HEAD then: CAL-470's adv-reach and the
# sessions its triggers and predicates touch, and leash-riders again.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
while ! grep -q "checkall done 372" "$S/done372.txt" 2>/dev/null; do
    sleep 20
done
cd "$S/wt-land" || exit 1
c=$(git rev-parse --short HEAD)
bash "$S/runat_agent.sh" 373 "$S/wt-clear" "$c" adv-reach leash-riders hivebreak allays allay-notes raid raid-wave strider-ride striders boats riding powder horn-spyglass steered
