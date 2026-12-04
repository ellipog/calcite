#!/bin/bash
# CAL-562 alone (wt575, 3eabaea4, batch 745) and CAL-608 alone (wt608, 4d0e3ed7, batch 746) on
# main f35de2da, on the sessions where the pair sent light vanilla doesn't.
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
sessions="structure-piece place-edge place-commands fortress compressed spawn-eggs"
RIG_SLOTS=6 bash $S/batch.sh 745 $S/wt575 3eabaea4 $sessions > /dev/null 2>&1 &
sleep 2
RIG_SLOTS=6 bash $S/batch.sh 746 $S/wt608 4d0e3ed7 $sessions > /dev/null 2>&1 &
wait
grep -h '^done' $S/done745.txt $S/done746.txt
