#!/bin/bash
# CAL-608's light check: structure-piece, place-edge and place-commands twice on CAL-608's commit
# (wt608, batches 736 then 737) and twice on main (wt575, 738 then 739), each pair one after the
# other, so its second run reads vanilla from the cache and only Calcite's side can differ.
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
sessions="structure-piece place-edge place-commands"
(RIG_SLOTS=6 bash $S/batch.sh 736 $S/wt608 08e68208 $sessions > /dev/null 2>&1; RIG_SLOTS=6 bash $S/batch.sh 737 $S/wt608 08e68208 $sessions > /dev/null 2>&1) &
(RIG_SLOTS=6 bash $S/batch.sh 738 $S/wt575 617f2ce3 $sessions > /dev/null 2>&1; RIG_SLOTS=6 bash $S/batch.sh 739 $S/wt575 617f2ce3 $sessions > /dev/null 2>&1) &
wait
grep -h '^done' $S/done736.txt $S/done737.txt $S/done738.txt $S/done739.txt
