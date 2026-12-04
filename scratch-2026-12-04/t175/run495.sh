#!/bin/bash
# CAL-495 on main cc091427 (ad1b82db): its 14 new sessions and those its items touch, in wt495
# (batch 766) and wt495c (batch 767).
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
H=ad1b82db
if [ ! -d "$S/wt495c" ]; then
    git -C "$S/wt495" worktree add -q --detach "$S/wt495c" $H || exit 1
fi
RIG_SLOTS=6 bash $S/batch.sh 766 $S/wt495 $H use-after adventure-predicates placed-setups egg-babies dispense-more book-resolve vehicle-data egg-components fox-consumables fox-eats lectern-menu spawn-eggs > /dev/null 2>&1 &
sleep 2
RIG_SLOTS=6 bash $S/batch.sh 767 $S/wt495c $H villager-compost dispenser-events dropper-entities crafter-maps totem-teleport egg-entities egg-variants trident-drop > /dev/null 2>&1 &
wait
grep -h '^done' $S/done766.txt $S/done767.txt
