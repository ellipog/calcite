#!/bin/bash
# The CAL-541 timing stack (CAL-541, 312, 302, 236, 246, 400), rebased onto main as 06dae5ab, on
# 32 sessions in three worktrees at once: batches 742 (wt614b), 743 (wt600) and 744 (wt-bis2).
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
H=06dae5ab
RIG_SLOTS=6 bash $S/batch.sh 742 $S/wt614b $H select requeue death-bursts world-commands siege huddle zoglins dragon-fireball spill use-books death > /dev/null 2>&1 &
sleep 2
RIG_SLOTS=6 bash $S/batch.sh 743 $S/wt600 $H watched-uses end gateways fight-respawn tp-dimension duel-thorns compressed chunk-spawns odd-spawns crops trees > /dev/null 2>&1 &
sleep 2
RIG_SLOTS=6 bash $S/batch.sh 744 $S/wt-bis2 $H raid-wave phantoms pack-enchantments structure-piece place-edge maps compost ghast-clouds clicks spectator-chunks > /dev/null 2>&1 &
wait
grep -h '^done' $S/done742.txt $S/done743.txt $S/done744.txt
