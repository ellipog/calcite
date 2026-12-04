#!/bin/bash
# Runs batches 345-347 one after another, once batch 344 has finished (its checkall line), or
# its done file has sat unchanged for 15 minutes (its waiter stopped); then 344 again if needed.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
while ! grep -q "checkall done 344" "$S/done344.txt" 2>/dev/null; do
    age=$(( $(date +%s) - $(stat -c %Y "$S/done344.txt") ))
    if [ "$age" -gt 900 ]; then
        break
    fi
    sleep 20
done
cd "$S/wt-land" || exit 1
c=$(git rev-parse --short HEAD)
if ! grep -q "all done 344" "$S/done344.txt"; then
    bash "$S/runat_agent.sh" 344b "$S/wt-clear" "$c" fox-eat fox-berries wandering-trader
fi
bash "$S/runat_agent.sh" 345 "$S/wt-clear" "$c" zombie-reinforce zombie spawn-eggs spawners spawner-cart
c=$(git rev-parse --short HEAD)
bash "$S/runat_agent.sh" 346 "$S/wt-clear" "$c" campfire-cook use-items guardian-squid shulker-split arrow-thorns
c=$(git rev-parse --short HEAD)
bash "$S/runat_agent.sh" 347 "$S/wt-clear" "$c" tnt bullet-hit dispense-rockets conduit hive-fire ghast-reflect
echo "chain done" >> "$S/done347.txt"
