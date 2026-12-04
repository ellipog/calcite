#!/bin/bash
# After batch 304: batch 305 on c7d30562, a villager looks for cats as world.mob numbers them
# (CAL-438), with the sessions that have villagers and cats, the agent built from it.
set -u
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
until grep -q "chain done" "$S/done304.txt" 2>/dev/null; do sleep 20; done
bash "$S/runat_agent.sh" 305 "$S/wt-clear" c7d30562 place-commands village-cats villagers villager cats golem-cats village-zombie
echo "chain done" >> "$S/done305.txt"
