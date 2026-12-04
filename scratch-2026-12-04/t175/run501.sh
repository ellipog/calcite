#!/bin/bash
# CAL-504/501 on main 98c34a2b (d022b855): its 13 sessions and a broad set, as the chunk send order
# and the tick gate reach every session's join, in wt501 (batch 779) and wt501b (batch 780).
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
H=d022b855
if [ ! -d "$S/wt501b" ]; then
    git -C "$S/wt501" worktree add -q --detach "$S/wt501b" $H || exit 1
fi
RIG_SLOTS=6 bash $S/batch.sh 779 $S/wt501 $H place-edge place-commands structure-piece structure-origin world-commands op-screens jigsaw-generate command-blocks command-place op-blocks hive-fire locked locks-vines template-loot spectator-chunks view-distance simulation-distance chunk-spawns entity-tp tp-dimension tp-riders spawn debug-views odd-spawns fortress-spawns > /dev/null 2>&1 &
sleep 2
RIG_SLOTS=6 bash $S/batch.sh 780 $S/wt501b $H arrows stands dragon maps cartography explorer-maps villagers foxes cats boats spawners trial-spawners vaults brushes compost container-loot adv-reach loot-predicates turtles guardians riptide hives shulkers wither happy-ghasts end-portal-riders mob-waypoints lightning beeflight leashwalk fuzz-1-40 fuzz-2-40 > /dev/null 2>&1 &
wait
grep -h '^done\|failed' $S/done779.txt $S/done780.txt
