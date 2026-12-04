#!/bin/bash
# CAL-562 alone (wt575 3eabaea4, batch 747) against main (wt591 f35de2da, batch 748) on the
# sessions whose natural spawning reads structures, and fuzz-19-40 for CAL-542; and CAL-608 alone
# (wt608 4d0e3ed7, batch 749) against main's 748 on place-edge, both kept for the light traces.
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
spawns="fortress-spawns cats village-cats odd-spawns chunk-spawns"
RIG_SLOTS=6 bash $S/batch.sh 747 $S/wt575 3eabaea4 $spawns fuzz-19-40 fuzz-70-40 > /dev/null 2>&1 &
sleep 2
RIG_SLOTS=6 bash $S/batchf.sh 748 $S/wt591 f35de2da "--keep" place-edge $spawns > /dev/null 2>&1 &
sleep 2
RIG_SLOTS=6 bash $S/batchf.sh 749 $S/wt608 4d0e3ed7 "--keep" place-edge > /dev/null 2>&1 &
wait
grep -h '^done' $S/done747.txt $S/done748.txt $S/done749.txt
