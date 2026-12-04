#!/bin/bash
# CAL-676 on main cc091427 (59088c76): the entity and block sessions its rows touch, in three
# worktrees, batches 757 (wt-bis2), 758 (wt501) and 759 (wt591).
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
H=59088c76
RIG_SLOTS=6 bash $S/batch.sh 757 $S/wt-bis2 $H foxes fox-eat fox-food cat-relax cats happy-ghasts ghast-clouds villagers villager shulkers shulker-rides fishing > /dev/null 2>&1 &
sleep 2
RIG_SLOTS=6 bash $S/batch.sh 758 $S/wt501 $H dragon dragon-strikes dragon-death wither boat-leads boats stands stand-hits riptide riptide-hit end-pearl rod-hooks > /dev/null 2>&1 &
sleep 2
RIG_SLOTS=6 bash $S/batch.sh 759 $S/wt591 $H falling tp-dimension mob-waypoints hives bees spawners trial-spawners spawner-kinds gateways portal-riders end-portal-riders tridents > /dev/null 2>&1 &
wait
grep -h '^done' $S/done757.txt $S/done758.txt $S/done759.txt
